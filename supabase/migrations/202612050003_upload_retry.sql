-- Idempotent upload registration: a retry reuses the same order item and storage path.
alter table public.order_items
  add column if not exists client_file_id uuid;

create unique index if not exists order_items_order_client_file_uidx
  on public.order_items(order_id, client_file_id)
  where client_file_id is not null;
