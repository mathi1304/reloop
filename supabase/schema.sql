create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text not null default '',
  phone text,
  role text not null check (role in ('seller','buyer')),
  city text not null default 'Coimbatore',
  created_at timestamptz not null default now()
);

create table public.materials (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null,
  category text not null,
  description text,
  quantity numeric not null check (quantity > 0),
  unit text not null default 'pieces',
  condition text not null check (condition in ('new','good','fair')),
  price numeric not null check (price >= 0),
  location text not null,
  image_url text,
  status text not null default 'available' check (status in ('available','reserved','sold')),
  created_at timestamptz not null default now()
);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  material_id uuid not null references public.materials on delete cascade,
  buyer_id uuid not null references public.profiles,
  seller_id uuid not null references public.profiles,
  status text not null default 'pending' check (status in ('pending','accepted','rejected')),
  created_at timestamptz not null default now()
);

create table public.transport_pools (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references public.profiles,
  area text not null,
  vehicle_cost numeric not null default 0,
  status text not null default 'open' check (status in ('open','closed')),
  created_at timestamptz not null default now()
);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  reservation_id uuid not null unique references public.reservations,
  material_id uuid not null references public.materials,
  buyer_id uuid not null references public.profiles,
  seller_id uuid not null references public.profiles,
  amount numeric not null,
  pool_id uuid references public.transport_pools,
  status text not null default 'initiated' check (status in ('initiated','completed')),
  created_at timestamptz not null default now()
);

create table public.handovers (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null unique references public.transactions,
  reference text not null unique,
  code text not null,
  verified_at timestamptz
);

create table public.impact_records (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null unique references public.transactions,
  material_id uuid not null references public.materials,
  quantity numeric not null,
  unit text not null,
  estimated_weight_kg numeric,
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, full_name, role)
  values (new.id,
          coalesce(new.raw_user_meta_data->>'full_name', ''),
          coalesce(new.raw_user_meta_data->>'role', 'buyer'));
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.materials enable row level security;
alter table public.reservations enable row level security;
alter table public.transport_pools enable row level security;
alter table public.transactions enable row level security;
alter table public.handovers enable row level security;
alter table public.impact_records enable row level security;

revoke all on public.profiles, public.materials, public.reservations, public.transport_pools,
  public.transactions, public.handovers, public.impact_records from anon, authenticated;
grant select on public.materials to anon;
grant select on public.profiles, public.materials, public.reservations, public.transport_pools,
  public.transactions, public.handovers, public.impact_records to authenticated;
grant update (full_name, phone, city) on public.profiles to authenticated;
grant insert, update, delete on public.materials to authenticated;
grant insert on public.transport_pools to authenticated;

create policy "profile read" on public.profiles for select to authenticated using (
  id = auth.uid() or exists (select 1 from public.reservations r
    where (r.buyer_id = profiles.id and r.seller_id = auth.uid())
       or (r.seller_id = profiles.id and r.buyer_id = auth.uid())));
create policy "profile update" on public.profiles for update to authenticated using (id = auth.uid());

create policy "public browse" on public.materials for select to anon using (status = 'available');
create policy "member browse" on public.materials for select to authenticated using (
  status = 'available' or seller_id = auth.uid() or exists (
    select 1 from public.reservations r where r.material_id = materials.id and r.buyer_id = auth.uid()));
create policy "seller insert" on public.materials for insert to authenticated with check (
  seller_id = auth.uid() and exists (
    select 1 from public.profiles p where p.id = auth.uid() and p.role = 'seller'));
create policy "seller update" on public.materials for update to authenticated using (seller_id = auth.uid());
create policy "seller delete" on public.materials for delete to authenticated using (seller_id = auth.uid());

create policy "own reservations" on public.reservations for select to authenticated
  using (auth.uid() in (buyer_id, seller_id));
create policy "own transactions" on public.transactions for select to authenticated
  using (auth.uid() in (buyer_id, seller_id));
create policy "seller sees code" on public.handovers for select to authenticated using (
  exists (select 1 from public.transactions t where t.id = transaction_id and t.seller_id = auth.uid()));
create policy "pool read" on public.transport_pools for select to authenticated using (true);
create policy "pool create" on public.transport_pools for insert to authenticated
  with check (created_by = auth.uid());
create policy "impact read" on public.impact_records for select to authenticated using (true);

create function public.reserve_material(p_material uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare m materials; rid uuid;
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'buyer') then
    raise exception 'Only buyers can reserve';
  end if;
  update materials set status = 'reserved' where id = p_material and status = 'available' returning * into m;
  if m.id is null then raise exception 'Material not available'; end if;
  insert into reservations (material_id, buyer_id, seller_id)
  values (m.id, auth.uid(), m.seller_id) returning id into rid;
  return rid;
end $$;

create function public.respond_reservation(p_reservation uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = public as $$
declare r reservations; tid uuid;
begin
  update reservations set status = case when p_accept then 'accepted' else 'rejected' end
  where id = p_reservation and seller_id = auth.uid() and status = 'pending' returning * into r;
  if r.id is null then raise exception 'Reservation not found'; end if;
  if not p_accept then
    update materials set status = 'available' where id = r.material_id;
    return;
  end if;
  insert into transactions (reservation_id, material_id, buyer_id, seller_id, amount)
  select r.id, m.id, r.buyer_id, r.seller_id, m.price * m.quantity from materials m where m.id = r.material_id
  returning id into tid;
  insert into handovers (transaction_id, reference, code)
  values (tid, 'RL-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
          lpad(floor(random() * 1000000)::int::text, 6, '0'));
end $$;

create function public.verify_handover(p_reference text, p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare t transactions;
begin
  select tx.* into t from transactions tx join handovers h on h.transaction_id = tx.id
  where h.reference = p_reference and h.code = p_code and h.verified_at is null and tx.buyer_id = auth.uid();
  if t.id is null then raise exception 'Invalid or already verified'; end if;
  update handovers set verified_at = now() where transaction_id = t.id;
  update transactions set status = 'completed' where id = t.id;
  update materials set status = 'sold' where id = t.material_id;
  insert into impact_records (transaction_id, material_id, quantity, unit)
  select t.id, m.id, m.quantity, m.unit from materials m where m.id = t.material_id;
  return t.id;
end $$;

revoke execute on function public.reserve_material(uuid), public.respond_reservation(uuid, boolean),
  public.verify_handover(text, text) from public, anon;
grant execute on function public.reserve_material(uuid), public.respond_reservation(uuid, boolean),
  public.verify_handover(text, text) to authenticated;