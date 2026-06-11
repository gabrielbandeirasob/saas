create or replace function public.has_permission(permission_code text, scoped_department_id uuid default null)
returns boolean
language sql
stable
security definer
set search_path = public, app
as $$
  select app.has_permission(permission_code, scoped_department_id)
$$;

create or replace function app.has_saas_permission(permission_code text)
returns boolean
language sql
stable
security definer
set search_path = public, app
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = auth.uid()
      and p.status = 'active'
      and p.is_platform_admin
  )
  and (
    not exists (
      select 1
      from public.saas_admin_user_roles saur
      where saur.user_id = auth.uid()
    )
    or exists (
      select 1
      from public.saas_admin_user_roles saur
      join public.saas_admin_role_permissions sarp on sarp.role_id = saur.role_id
      where saur.user_id = auth.uid()
        and sarp.permission_code = permission_code
    )
  )
$$;

create or replace function public.has_saas_permission(permission_code text)
returns boolean
language sql
stable
security definer
set search_path = public, app
as $$
  select app.has_saas_permission(permission_code)
$$;

grant usage on schema app to authenticated;
grant execute on function public.has_permission(text, uuid) to authenticated;
grant execute on function public.has_saas_permission(text) to authenticated;
