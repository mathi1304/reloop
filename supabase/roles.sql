grant update (role) on public.profiles to authenticated;

-- stops someone switching to buyer and reserving their own listing
create or replace function public.reserve_material(p_material uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare m materials; rid uuid;
begin
  if not exists (select 1 from profiles where id = auth.uid() and role = 'buyer') then
    raise exception 'Only buyers can reserve';
  end if;
  update materials set status = 'reserved'
  where id = p_material and status = 'available' and seller_id <> auth.uid() returning * into m;
  if m.id is null then raise exception 'Material not available'; end if;
  insert into reservations (material_id, buyer_id, seller_id)
  values (m.id, auth.uid(), m.seller_id) returning id into rid;
  return rid;
end $$;