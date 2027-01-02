-- Photos on flatmate posts. Run after flatmates.sql.
alter table public.posts add column photos text[] not null default '{}' check (cardinality(photos) <= 6);
grant insert (photos) on public.posts to authenticated;

-- A post may only point at its owner's own uploads.
create policy "own photos only" on public.posts as restrictive for insert to authenticated with check (
  not exists (select 1 from unnest(photos) as x(path) where x.path not like auth.uid()::text || '/%'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-photos', 'post-photos', false, 2097152, array['image/jpeg']);

create function public.photos_by_me() returns bigint language sql stable security definer set search_path = public as $$
  select count(*) from storage.objects where bucket_id = 'post-photos' and (storage.foldername(name))[1] = auth.uid()::text $$;
revoke execute on function public.photos_by_me() from public, anon;
grant execute on function public.photos_by_me() to authenticated;

create policy "add own photos" on storage.objects for insert to authenticated with check (
  bucket_id = 'post-photos' and (storage.foldername(name))[1] = auth.uid()::text
  and public.can_use_board() and public.photos_by_me() < 24);
-- Seen by the uploader, and by whoever can see a post that uses the photo.
create policy "see post photos" on storage.objects for select to authenticated using (
  bucket_id = 'post-photos' and ((storage.foldername(name))[1] = auth.uid()::text
  or exists (select 1 from public.posts p where objects.name = any (p.photos))));
create policy "remove own photos" on storage.objects for delete to authenticated using (
  bucket_id = 'post-photos' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin()));
