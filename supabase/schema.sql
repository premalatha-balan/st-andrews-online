-- Run once in the Supabase SQL editor. Then add your own email:
--   insert into public.admins (email) values ('you@example.com');

create table public.admins (email text primary key);

create table public.reports (
  id bigint generated always as identity primary key,
  place_id text not null check (char_length(place_id) <= 30),
  place_name text not null check (char_length(place_name) <= 120),
  kind text not null check (kind in ('hours','address','phone','website','closed','other')),
  message text not null check (char_length(message) between 1 and 500),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

create table public.corrections (
  place_id text primary key,
  hours text, address text, phone text, website text,
  closed boolean,
  updated_at timestamptz not null default now()
);

-- Anyone can sign in by email link, so being signed in is not enough.
create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(auth.jwt() ->> 'email'))
$$;

alter table public.admins enable row level security;
alter table public.reports enable row level security;
alter table public.corrections enable row level security;

revoke all on public.admins, public.reports, public.corrections from anon, authenticated;
grant insert on public.reports to anon, authenticated;
grant select, update on public.reports to authenticated;
grant select on public.corrections to anon, authenticated;
grant insert, update on public.corrections to authenticated;

create policy "anyone can report" on public.reports for insert to anon, authenticated with check (status = 'pending');
create policy "admin reads reports" on public.reports for select to authenticated using (public.is_admin());
create policy "admin updates reports" on public.reports for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "anyone reads corrections" on public.corrections for select to anon, authenticated using (true);
create policy "admin adds corrections" on public.corrections for insert to authenticated with check (public.is_admin());
create policy "admin edits corrections" on public.corrections for update to authenticated using (public.is_admin()) with check (public.is_admin());
