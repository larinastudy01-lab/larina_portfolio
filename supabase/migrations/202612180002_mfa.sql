begin;
alter table public.admin_roles add column require_mfa boolean not null default false;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists(select 1 from public.admin_roles where user_id = (select auth.uid()) and active
    and (not require_mfa or (select auth.jwt()->>'aal') = 'aal2'));
$$;
create function public.set_admin_mfa(p_enabled boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() or coalesce(auth.jwt()->>'aal','aal1') <> 'aal2' then
    raise exception 'Verified second factor required' using errcode='42501';
  end if;
  update public.admin_roles set require_mfa=p_enabled where user_id=auth.uid();
end $$;
revoke all on function public.set_admin_mfa(boolean) from public,anon;
grant execute on function public.set_admin_mfa(boolean) to authenticated;
commit;
