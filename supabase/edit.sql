-- Let a poster change their own post. It goes back to be checked. Run after photos.sql.
-- A function, not an update grant, so that a poster can never set status or expiry.
create function public.edit_post(p_id bigint, p_area text, p_rent int, p_from date, p_bedrooms int, p_details text,
  p_reg text, p_epc text, p_hmo text, p_photos text[]) returns void
language plpgsql security definer set search_path = public as $$
declare old public.posts;
begin
  select * into old from public.posts where id = p_id and owner = auth.uid() for update;
  if old.id is null or not public.can_use_board() then raise exception 'You cannot change this post'; end if;
  if (old.status = 'rejected' or old.expires_at <= now()) and public.posts_by_me() >= 3 then
    raise exception 'You can have three posts at a time'; end if;
  if exists (select 1 from unnest(p_photos) as x(path) where x.path not like auth.uid()::text || '/%') then
    raise exception 'You can only use your own photos'; end if;
  update public.posts set area = p_area, rent = p_rent, available_from = p_from, bedrooms = p_bedrooms, details = p_details,
    reg_number = p_reg, epc = p_epc, hmo = p_hmo, photos = p_photos, status = 'pending' where id = p_id;
end $$;
revoke execute on function public.edit_post(bigint, text, int, date, int, text, text, text, text, text[]) from public, anon;
grant execute on function public.edit_post(bigint, text, int, date, int, text, text, text, text, text[]) to authenticated;
