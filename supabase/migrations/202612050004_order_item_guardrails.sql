-- Database-level enforcement for file-count, file-size, order-state and path rules.
-- The parent order row is locked so concurrent uploads cannot exceed the shop limit.
create or replace function public.enforce_order_item_limits()
returns trigger
language plpgsql
as $$
declare
  v_shop_id uuid;
  v_status public.order_status;
  v_expires_at timestamptz;
  v_max_files smallint;
  v_max_size bigint;
  v_existing_count integer;
begin
  select o.shop_id, o.status, o.expires_at,
         s.max_files_per_order, s.max_file_size_bytes
    into v_shop_id, v_status, v_expires_at, v_max_files, v_max_size
  from public.orders o
  join public.shops s on s.id = o.shop_id
  where o.id = new.order_id and s.is_active = true
  for update of o;

  if not found then
    raise exception 'Order or active shop not found';
  end if;

  if v_status <> 'pending' or v_expires_at <= now() then
    raise exception 'Order is no longer accepting files';
  end if;

  if new.file_size_bytes > v_max_size then
    raise exception 'File exceeds the shop size limit';
  end if;

  if new.storage_path not like v_shop_id::text || '/' || new.order_id::text || '/%' then
    raise exception 'Invalid storage path';
  end if;

  select count(*) into v_existing_count
  from public.order_items oi
  where oi.order_id = new.order_id
    and (new.client_file_id is null or oi.client_file_id is distinct from new.client_file_id);

  if v_existing_count >= v_max_files then
    raise exception 'Maximum number of files reached';
  end if;

  return new;
end;
$$;

drop trigger if exists order_items_limit_guard on public.order_items;
create trigger order_items_limit_guard
before insert on public.order_items
for each row execute function public.enforce_order_item_limits();
