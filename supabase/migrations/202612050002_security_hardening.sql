-- Security hardening for AsPrint.
-- Public clients must use the server API for order creation and uploads.
-- The Vercel server uses the Supabase service role key, never exposed to the browser.

drop policy if exists "Public can submit orders to active shops" on public.orders;
drop policy if exists "Public can add items to pending orders" on public.order_items;

-- Keep shop discovery limited to the public fields returned by the client API.
-- RLS controls rows, not columns: do not expose shops directly from the browser
-- for public shop lookup. The public API will return an explicit safe projection.
drop policy if exists "Public can view active shop profile" on public.shops;

-- Enforce valid order status transitions in the database as a second line of defense.
create or replace function public.enforce_order_status_transition()
returns trigger
language plpgsql
as $$
begin
  if new.status = old.status then
    return new;
  end if;

  if not (
    (old.status = 'pending' and new.status in ('processing', 'cancelled'))
    or (old.status = 'processing' and new.status in ('completed', 'cancelled'))
    or (old.status = 'completed' and new.status = 'picked_up')
  ) then
    raise exception 'Invalid order status transition: % -> %', old.status, new.status;
  end if;

  return new;
end;
$$;

drop trigger if exists orders_status_transition_guard on public.orders;
create trigger orders_status_transition_guard
before update of status on public.orders
for each row execute function public.enforce_order_status_transition();

-- Bucket is private. Uploads and downloads are mediated by server-side signed URLs.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'asprint-private',
  'asprint-private',
  false,
  20971520,
  array[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
    'image/heic'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

-- No anon storage policies: anonymous browser uploads/downloads are denied.
-- Authenticated owners can read/remove files only under their own shop folder.
create policy "Owners can read files from their shops"
on storage.objects for select to authenticated
using (
  bucket_id = 'asprint-private'
  and exists (
    select 1 from public.shops s
    where s.id::text = (storage.foldername(name))[1]
      and s.owner_id = (select auth.uid())
  )
);

create policy "Owners can delete files from their shops"
on storage.objects for delete to authenticated
using (
  bucket_id = 'asprint-private'
  and exists (
    select 1 from public.shops s
    where s.id::text = (storage.foldername(name))[1]
      and s.owner_id = (select auth.uid())
  )
);

-- Restrict cleanup log access to service_role by intentionally defining no client policies.
