-- ReLoop Shift 2 Additive Migration:
-- 1) Prevent sellers from mutating materials.status directly (status transitions
--    must go through reserve_material, respond_reservation, and verify_handover RPCs).
-- 2) Add secure RPC create_transport_pool to persist pooled trips and link transactions.pool_id.
-- Safe to run once after schema.sql, storage.sql, and roles.sql.

revoke update on public.materials from authenticated;
grant update (
  title,
  category,
  description,
  quantity,
  unit,
  condition,
  price,
  location,
  image_url
) on public.materials to authenticated;

create or replace function public.create_transport_pool(
  p_area text,
  p_vehicle_cost numeric,
  p_transaction_ids uuid[]
) returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_pool_id uuid;
  v_eligible_count int;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if p_area is null or length(trim(p_area)) = 0 then
    raise exception 'Route area summary is required';
  end if;

  if p_vehicle_cost is null or p_vehicle_cost < 0 then
    raise exception 'Vehicle cost must be non-negative';
  end if;

  if p_transaction_ids is null or array_length(p_transaction_ids, 1) is null then
    raise exception 'At least one transaction is required to create a pool';
  end if;

  -- Verify caller is a participant (buyer or seller) of at least one included transaction
  select count(*) into v_eligible_count
  from public.transactions t
  where t.id = any(p_transaction_ids)
    and t.status = 'initiated'
    and t.pool_id is null
    and auth.uid() in (t.buyer_id, t.seller_id);

  if v_eligible_count = 0 then
    raise exception 'No eligible unpooled transactions found for your account';
  end if;

  insert into public.transport_pools (created_by, area, vehicle_cost, status)
  values (auth.uid(), trim(p_area), p_vehicle_cost, 'open')
  returning id into v_pool_id;

  update public.transactions
  set pool_id = v_pool_id
  where id = any(p_transaction_ids)
    and status = 'initiated'
    and pool_id is null
    and auth.uid() in (buyer_id, seller_id);

  return v_pool_id;
end $$;

revoke execute on function public.create_transport_pool(text, numeric, uuid[]) from public, anon;
grant execute on function public.create_transport_pool(text, numeric, uuid[]) to authenticated;
