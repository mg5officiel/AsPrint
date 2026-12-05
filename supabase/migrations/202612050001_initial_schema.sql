-- AsPrint initial schema and Row Level Security.
-- Run in Supabase SQL Editor or through Supabase CLI migrations.

create extension if not exists pgcrypto;

create type public.order_status as enum (
  'pending', 'processing', 'completed', 'picked_up', 'cancelled'
);

create type public.print_color as enum ('color', 'black_white');
create type public.print_sides as enum ('simplex', 'duplex');
create type public.paper_size as enum ('A4', 'A3', 'A5', 'other');
create type public.finishing_type as enum ('none', 'binding', 'stapling', 'lamination');

create sequence if not exists public.order_code_seq start 1;

create table public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 2 and 100),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  phone text,
  address text,
  description text,
  is_active boolean not null default true,
  allowed_extensions text[] not null default array['pdf','doc','docx','jpg','jpeg','png','heic'],
  max_file_size_bytes bigint not null default 20971520 check (max_file_size_bytes between 1 and 20971520),
  max_files_per_order smallint not null default 10 check (max_files_per_order between 1 and 10),
  expiration_hours smallint not null default 24 check (expiration_hours between 1 and 24),
  default_language text not null default 'fr' check (default_language in ('bm','fr','en','ar')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  order_code text not null unique,
  status public.order_status not null default 'pending',
  client_first_name text,
  client_phone text,
  client_reference text,
  color_mode public.print_color not null default 'black_white',
  sides public.print_sides not null default 'simplex',
  paper_size public.paper_size not null default 'A4',
  paper_size_other text,
  finishing public.finishing_type not null default 'none',
  copies integer not null default 1 check (copies between 1 and 500),
  note text check (note is null or char_length(note) <= 1000),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  storage_path text not null unique,
  original_filename text not null,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes > 0 and file_size_bytes <= 20971520),
  created_at timestamptz not null default now()
);

create table public.cleanup_logs (
  id bigint generated always as identity primary key,
  order_id uuid,
  storage_path text,
  operation text not null,
  success boolean not null default false,
  error_message text,
  created_at timestamptz not null default now()
);

create index shops_owner_id_idx on public.shops(owner_id);
create index orders_shop_created_idx on public.orders(shop_id, created_at desc);
create index orders_expiration_idx on public.orders(expires_at) where expires_at is not null;
create index orders_shop_status_idx on public.orders(shop_id, status);
create index order_items_order_id_idx on public.order_items(order_id);
create index cleanup_logs_created_idx on public.cleanup_logs(created_at desc);

-- Keep updated_at current for owner-edited records.
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger shops_set_updated_at before update on public.shops
for each row execute function public.set_updated_at();

create trigger orders_set_updated_at before update on public.orders
for each row execute function public.set_updated_at();

-- Prevent client-side callers from choosing the expiration date or order code.
create or replace function public.prepare_order_insert()
returns trigger language plpgsql as $$
declare
  shop_record public.shops%rowtype;
begin
  select * into shop_record from public.shops where id = new.shop_id;
  if not found or not shop_record.is_active then
    raise exception 'This print shop is unavailable';
  end if;
  new.order_code := 'ASP-' || lpad(nextval('public.order_code_seq')::text, 4, '0');
  new.expires_at := now() + make_interval(hours => shop_record.expiration_hours);
  return new;
end;
$$;

create trigger orders_prepare_insert before insert on public.orders
for each row execute function public.prepare_order_insert();

-- Clients may submit an order only to an active shop.
-- Anonymous clients cannot select orders; owners can only access their own shop's orders.
alter table public.shops enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.cleanup_logs enable row level security;

create policy "Owners can read their shops"
on public.shops for select to authenticated
using (owner_id = (select auth.uid()));

create policy "Owners can create their shops"
on public.shops for insert to authenticated
with check (owner_id = (select auth.uid()));

create policy "Owners can update their shops"
on public.shops for update to authenticated
using (owner_id = (select auth.uid()))
with check (owner_id = (select auth.uid()));

create policy "Public can view active shop profile"
on public.shops for select to anon, authenticated
using (is_active = true);

-- Order insert is allowed only for an active shop. Public order creation should
-- ultimately be routed through the server/RPC endpoint to enforce rate limits.
create policy "Public can submit orders to active shops"
on public.orders for insert to anon, authenticated
with check (
  status = 'pending'
  and exists (
    select 1 from public.shops s
    where s.id = shop_id and s.is_active = true
  )
);

create policy "Owners can read orders for their shops"
on public.orders for select to authenticated
using (
  exists (
    select 1 from public.shops s
    where s.id = shop_id and s.owner_id = (select auth.uid())
  )
);

create policy "Owners can update orders for their shops"
on public.orders for update to authenticated
using (
  exists (
    select 1 from public.shops s
    where s.id = shop_id and s.owner_id = (select auth.uid())
  )
)
with check (
  exists (
    select 1 from public.shops s
    where s.id = shop_id and s.owner_id = (select auth.uid())
  )
);

create policy "Public can add items to pending orders"
on public.order_items for insert to anon, authenticated
with check (
  exists (
    select 1 from public.orders o
    join public.shops s on s.id = o.shop_id
    where o.id = order_id and o.status = 'pending'
      and o.expires_at > now() and s.is_active = true
  )
);

create policy "Owners can read order items for their shops"
on public.order_items for select to authenticated
using (
  exists (
    select 1 from public.orders o
    join public.shops s on s.id = o.shop_id
    where o.id = order_id and s.owner_id = (select auth.uid())
  )
);

create policy "Owners can delete their shops' order items"
on public.order_items for delete to authenticated
using (
  exists (
    select 1 from public.orders o
    join public.shops s on s.id = o.shop_id
    where o.id = order_id and s.owner_id = (select auth.uid())
  )
);

-- No policies are created for cleanup_logs: only service_role/server operations
-- can read or write cleanup diagnostics.
