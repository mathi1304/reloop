insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('material-images', 'material-images', true, 5242880,
        array['image/jpeg','image/png','image/webp']);

create policy "upload own images" on storage.objects for insert to authenticated
with check (bucket_id = 'material-images' and (storage.foldername(name))[1] = auth.uid()::text);