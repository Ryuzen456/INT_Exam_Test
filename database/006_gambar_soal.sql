
alter table questions add column image text;
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('soal', 'soal', true, 2097152, array['image/png','image/jpeg','image/webp','image/gif'])
on conflict (id) do nothing;
-- hanya admin/guru ujian itu yang boleh mengunggah (folder = id ujian)
create policy soal_unggah on storage.objects for insert to authenticated
  with check (bucket_id='soal' and public.is_staff(((storage.foldername(name))[1])::uuid));

create function gambar(e uuid) returns json language sql security definer stable set search_path=public as $$
  select coalesce(json_object_agg(id, image),'{}') from questions where exam_id=e and image is not null
    and exists(select 1 from attempts where exam_id=e and user_id=auth.uid() and started_at is not null and banned_at is null) $$;
revoke execute on function gambar(uuid) from public, anon;
grant execute on function gambar(uuid) to authenticated;
