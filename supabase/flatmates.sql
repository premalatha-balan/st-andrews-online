-- Flatmate board. Run after schema.sql.
-- While board_settings.open is false, only emails in board_testers (and admins) can use it.

create table public.board_settings (id boolean primary key default true check (id), open boolean not null default false);
insert into public.board_settings default values;
create table public.board_testers (email text primary key);

create function public.can_use_board() returns boolean
language sql stable security definer set search_path = public as $$
  select auth.uid() is not null and (
    (select open from public.board_settings) or public.is_admin()
    or exists (select 1 from public.board_testers where lower(email) = lower(auth.jwt() ->> 'email')))
$$;

create table public.posts (
  id bigint generated always as identity primary key,
  owner uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null check (kind in ('room','looking','whole')),
  area text not null check (char_length(area) between 2 and 60),
  rent int not null check (rent between 1 and 20000),
  available_from date not null,
  bedrooms int check (bedrooms between 1 and 20),
  details text not null check (char_length(details) between 10 and 1000),
  reg_number text check (char_length(reg_number) between 5 and 60),
  epc text check (epc in ('A','B','C','D','E','F','G')),
  hmo text check (hmo in ('yes','no','unsure')),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days',
  constraint let_details check (kind = 'looking' or (reg_number is not null and epc is not null and hmo is not null)),
  constraint whole_bedrooms check (kind <> 'whole' or bedrooms is not null)
);

create table public.messages (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts on delete cascade,
  sender uuid not null default auth.uid() references auth.users on delete cascade,
  sender_email text not null default (auth.jwt() ->> 'email'),
  body text not null check (char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);

create table public.flags (
  id bigint generated always as identity primary key,
  post_id bigint not null references public.posts on delete cascade,
  message_id bigint references public.messages on delete cascade,
  reason text not null check (char_length(reason) between 3 and 500),
  reporter uuid not null default auth.uid() references auth.users on delete cascade,
  handled boolean not null default false,
  created_at timestamptz not null default now()
);

-- Limits, checked with definer rights so the row rules do not hide rows from the count.
create function public.posts_by_me() returns bigint language sql stable security definer set search_path = public as $$
  select count(*) from public.posts where owner = auth.uid() and status <> 'rejected' and expires_at > now() $$;
create function public.messages_by_me_today() returns bigint language sql stable security definer set search_path = public as $$
  select count(*) from public.messages where sender = auth.uid() and created_at > now() - interval '1 day' $$;
create function public.can_message(p bigint) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.posts where id = p and status = 'approved' and expires_at > now() and owner <> auth.uid()) $$;
create function public.owns_post(p bigint) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.posts where id = p and owner = auth.uid()) $$;
create function public.is_flagged(m bigint) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.flags where message_id = m) $$;

alter table public.board_settings enable row level security;
alter table public.board_testers enable row level security;
alter table public.posts enable row level security;
alter table public.messages enable row level security;
alter table public.flags enable row level security;

revoke all on public.board_settings, public.board_testers, public.posts, public.messages, public.flags from anon, authenticated;
-- Column grants: a poster cannot set status, owner or expiry; a sender cannot fake their email.
grant select, delete on public.posts to authenticated;
grant insert (kind, area, rent, available_from, bedrooms, details, reg_number, epc, hmo) on public.posts to authenticated;
grant update (status, expires_at) on public.posts to authenticated;
grant select on public.messages to authenticated;
grant insert (post_id, body) on public.messages to authenticated;
grant select on public.flags to authenticated;
grant insert (post_id, message_id, reason) on public.flags to authenticated;
grant update (handled) on public.flags to authenticated;

create policy "read posts" on public.posts for select to authenticated using (
  public.is_admin() or owner = auth.uid()
  or (public.can_use_board() and status = 'approved' and expires_at > now()));
create policy "add own post" on public.posts for insert to authenticated with check (
  public.can_use_board() and owner = auth.uid() and status = 'pending' and public.posts_by_me() < 3);
create policy "admin decides" on public.posts for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "remove own post" on public.posts for delete to authenticated using (owner = auth.uid() or public.is_admin());

create policy "read own or received" on public.messages for select to authenticated using (
  sender = auth.uid() or public.owns_post(post_id) or (public.is_admin() and public.is_flagged(id)));
create policy "send message" on public.messages for insert to authenticated with check (
  public.can_use_board() and sender = auth.uid() and public.can_message(post_id) and public.messages_by_me_today() < 10);

create policy "anyone signed in can flag" on public.flags for insert to authenticated with check (
  public.can_use_board() and reporter = auth.uid()
  and (message_id is null or exists (select 1 from public.messages m where m.id = message_id and m.post_id = flags.post_id)));
create policy "admin reads flags" on public.flags for select to authenticated using (public.is_admin());
create policy "admin handles flags" on public.flags for update to authenticated using (public.is_admin()) with check (public.is_admin());

revoke execute on function public.can_use_board(), public.posts_by_me(), public.messages_by_me_today(),
  public.can_message(bigint), public.owns_post(bigint), public.is_flagged(bigint) from public, anon;
grant execute on function public.can_use_board(), public.posts_by_me(), public.messages_by_me_today(),
  public.can_message(bigint), public.owns_post(bigint), public.is_flagged(bigint) to authenticated;
