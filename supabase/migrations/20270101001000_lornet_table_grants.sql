grant select on public.lornet_projects to anon, authenticated;
grant insert, update, delete on public.lornet_projects to authenticated;

grant select on public.lornet_admin_grants to authenticated;
grant select on public.lornet_activity_log to authenticated;

grant select, insert, delete on public.lornet_bookmarks to authenticated;
