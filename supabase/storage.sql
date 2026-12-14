-- Run this in Supabase SQL Editor to enable admin image uploads.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'travel-images',
  'travel-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Public can view travel images" on storage.objects;
create policy "Public can view travel images" on storage.objects
  for select to public
  using (bucket_id = 'travel-images');

drop policy if exists "Authenticated users can upload travel images" on storage.objects;
create policy "Authenticated users can upload travel images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'travel-images');

drop policy if exists "Authenticated users can update travel images" on storage.objects;
create policy "Authenticated users can update travel images" on storage.objects
  for update to authenticated
  using (bucket_id = 'travel-images')
  with check (bucket_id = 'travel-images');

drop policy if exists "Authenticated users can delete travel images" on storage.objects;
create policy "Authenticated users can delete travel images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'travel-images');
