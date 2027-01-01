create extension if not exists pgcrypto;

create table if not exists public.lornet_projects (
  id text primary key,
  slug text not null unique,
  title text not null,
  url text not null,
  description text not null default '',
  category text not null,
  status text not null,
  tags text[] not null default '{}',
  accent text not null default 'indigo',
  featured boolean not null default false,
  version text not null default 'v1.0',
  visits integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lornet_admin_grants (
  email text primary key check (email = lower(email)),
  label text not null default 'Admin',
  granted_by text not null,
  granted_at timestamptz not null default now(),
  last_active_at timestamptz not null default now()
);

create table if not exists public.lornet_activity_log (
  id uuid primary key default gen_random_uuid(),
  user_identifier text not null,
  is_guest boolean not null,
  account_status text not null,
  timestamp timestamptz not null default now(),
  page_or_project text not null,
  action text not null,
  details text not null default '',
  session_duration_sec integer not null default 1,
  referrer text not null default 'Direct',
  device text not null default 'Desktop'
);

create table if not exists public.lornet_bookmarks (
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id text not null references public.lornet_projects(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, project_id)
);

create index if not exists lornet_activity_timestamp_idx on public.lornet_activity_log (timestamp desc);
create index if not exists lornet_activity_user_idx on public.lornet_activity_log (user_identifier, timestamp desc);

create or replace function public.lornet_is_owner()
returns boolean language sql stable security definer set search_path = ''
as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) = 'lolfaw99@gmail.com'; $$;

create or replace function public.lornet_is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$
  select public.lornet_is_owner() or exists (
    select 1 from public.lornet_admin_grants g
    where g.email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

alter table public.lornet_projects enable row level security;
alter table public.lornet_admin_grants enable row level security;
alter table public.lornet_activity_log enable row level security;
alter table public.lornet_bookmarks enable row level security;

drop policy if exists "Projects are public" on public.lornet_projects;
create policy "Projects are public" on public.lornet_projects
  for select to anon, authenticated using (true);
drop policy if exists "Admins manage projects" on public.lornet_projects;
create policy "Admins manage projects" on public.lornet_projects
  for all to authenticated using (public.lornet_is_admin()) with check (public.lornet_is_admin());
drop policy if exists "Admins read grants" on public.lornet_admin_grants;
create policy "Admins read grants" on public.lornet_admin_grants
  for select to authenticated using (public.lornet_is_admin());
drop policy if exists "Owner controls grants" on public.lornet_admin_grants;
create policy "Owner controls grants" on public.lornet_admin_grants
  for all to authenticated using (public.lornet_is_owner())
  with check (public.lornet_is_owner() and email <> 'lolfaw99@gmail.com');
drop policy if exists "Admins read activity" on public.lornet_activity_log;
create policy "Admins read activity" on public.lornet_activity_log
  for select to authenticated using (public.lornet_is_admin());
drop policy if exists "Users read own bookmarks" on public.lornet_bookmarks;
create policy "Users read own bookmarks" on public.lornet_bookmarks
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Users manage own bookmarks" on public.lornet_bookmarks;
create policy "Users manage own bookmarks" on public.lornet_bookmarks
  for all to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create or replace function public.lornet_grant_admin(p_email text, p_label text default 'Admin')
returns void language plpgsql security definer set search_path = ''
as $$
declare normalized_email text := lower(trim(p_email));
begin
  if not public.lornet_is_owner() then raise exception 'Only the Owner can grant admin access'; end if;
  if normalized_email = 'lolfaw99@gmail.com' then raise exception 'The Owner account cannot be modified'; end if;
  insert into public.lornet_admin_grants(email, label, granted_by)
  values (normalized_email, coalesce(nullif(trim(p_label), ''), 'Admin'), lower(auth.jwt() ->> 'email'))
  on conflict (email) do nothing;
end;
$$;

create or replace function public.lornet_revoke_admin(p_email text)
returns void language plpgsql security definer set search_path = ''
as $$
declare normalized_email text := lower(trim(p_email));
begin
  if not public.lornet_is_owner() then raise exception 'Only the Owner can revoke admin access'; end if;
  if normalized_email = 'lolfaw99@gmail.com' then raise exception 'The Owner account cannot be modified'; end if;
  delete from public.lornet_admin_grants where email = normalized_email;
end;
$$;

create or replace function public.lornet_record_activity(
  p_guest_id text, p_page_or_project text, p_action text, p_details text,
  p_session_duration_sec integer, p_referrer text, p_device text
) returns void language plpgsql security definer set search_path = ''
as $$
declare
  actor_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  actor_role text := 'guest';
begin
  if auth.uid() is not null then
    actor_role := case when public.lornet_is_owner() then 'owner'
      when public.lornet_is_admin() then 'admin' else 'member' end;
  end if;
  insert into public.lornet_activity_log(
    user_identifier, is_guest, account_status, page_or_project, action, details,
    session_duration_sec, referrer, device
  ) values (
    case when auth.uid() is null then coalesce(nullif(p_guest_id, ''), 'guest') else actor_email end,
    auth.uid() is null, actor_role, left(p_page_or_project, 160), left(p_action, 80),
    left(p_details, 1000), greatest(1, least(coalesce(p_session_duration_sec, 1), 86400)),
    left(coalesce(nullif(p_referrer, ''), 'Direct'), 160),
    case when p_device in ('Desktop', 'Mobile', 'Tablet') then p_device else 'Desktop' end
  );
end;
$$;

create or replace function public.lornet_record_launch(p_project_id text)
returns void language sql security definer set search_path = ''
as $$ update public.lornet_projects set visits = visits + 1 where id = p_project_id and status <> 'Archived'; $$;

revoke all on function public.lornet_grant_admin(text, text) from public, anon;
grant execute on function public.lornet_grant_admin(text, text) to authenticated;
revoke all on function public.lornet_revoke_admin(text) from public, anon;
grant execute on function public.lornet_revoke_admin(text) to authenticated;
revoke all on function public.lornet_record_activity(text, text, text, text, integer, text, text) from public;
grant execute on function public.lornet_record_activity(text, text, text, text, integer, text, text) to anon, authenticated;
revoke all on function public.lornet_record_launch(text) from public;
grant execute on function public.lornet_record_launch(text) to anon, authenticated;

insert into public.lornet_projects (id, slug, title, url, description, category, status, tags, accent, featured, version)
values
  ('prj_astrovision', 'astrovision', 'AstroVision', 'https://swisdev.github.io/AstroVision/', 'Hosted web deployment on GitHub Pages.', 'Web Apps', 'Up', array['Web', 'GitHub Pages'], 'indigo', true, 'v1.0'),
  ('prj_swism_portfolio', 'swism-portfolio', 'Swism Portfolio', 'https://swisdev.github.io/swism-portfolio/', 'Personal portfolio website hosted on GitHub Pages.', 'Design Systems', 'Up', array['Portfolio', 'GitHub Pages'], 'cyan', true, 'v1.0'),
  ('prj_lornetweb_repo', 'lornetweb', 'Lornet Repository', 'https://github.com/swisdev/lornetweb', 'Source repository and deployment pipeline for the Lornet hub.', 'Developer Tools', 'Live', array['Source', 'GitHub'], 'pearl', false, 'main')
on conflict (id) do nothing;

do $$ begin
  alter publication supabase_realtime add table public.lornet_projects;
exception when duplicate_object then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.lornet_admin_grants;
exception when duplicate_object then null;
end $$;
do $$ begin
  alter publication supabase_realtime add table public.lornet_activity_log;
exception when duplicate_object then null;
end $$;
