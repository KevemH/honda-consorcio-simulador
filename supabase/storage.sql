-- Armazenamento de imagens dos vendedores
-- Execute uma única vez no Supabase > SQL Editor.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'vendor-assets',
  'vendor-assets',
  true,
  5242880,
  array['image/jpeg','image/png','image/webp','image/gif','image/avif']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view vendor images" on storage.objects;
create policy "Public can view vendor images"
on storage.objects for select
using (bucket_id = 'vendor-assets');

drop policy if exists "Vendors upload own images" on storage.objects;
create policy "Vendors upload own images"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'vendor-assets'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Vendors update own images" on storage.objects;
create policy "Vendors update own images"
on storage.objects for update
to authenticated
using (
  bucket_id = 'vendor-assets'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'vendor-assets'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "Vendors delete own images" on storage.objects;
create policy "Vendors delete own images"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'vendor-assets'
  and (storage.foldername(name))[1] = auth.uid()::text
);
