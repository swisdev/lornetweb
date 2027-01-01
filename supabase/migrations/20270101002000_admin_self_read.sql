drop policy if exists "Users read own admin grant" on public.lornet_admin_grants;
create policy "Users read own admin grant" on public.lornet_admin_grants
  for select to authenticated
  using (email = lower(coalesce(auth.jwt() ->> 'email', '')));
