create extension if not exists pgcrypto;
create schema if not exists app;

do $$
begin
  create type public.tenant_status as enum ('trial', 'active', 'suspended', 'cancelled');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.profile_status as enum ('invited', 'active', 'blocked', 'inactive');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.invitation_status as enum ('pending', 'accepted', 'expired', 'revoked');
exception when duplicate_object then null;
end $$;

do $$
begin
  create type public.subscription_status as enum ('trialing', 'active', 'past_due', 'suspended', 'cancelled');
exception when duplicate_object then null;
end $$;

create or replace function app.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create table if not exists public.subscription_plans (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  max_users integer not null default 5,
  max_tickets_month integer not null default 1000,
  max_storage_mb integer not null default 1024,
  max_channels integer not null default 2,
  features jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$'),
  status public.tenant_status not null default 'trial',
  plan_id uuid references public.subscription_plans(id),
  trial_ends_at timestamptz,
  account_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tenant_settings (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  platform_name text not null default 'Atende SaaS',
  logo_path text,
  favicon_path text,
  primary_color text not null default '#0f766e',
  secondary_color text not null default '#f59e0b',
  allow_guest_tickets boolean not null default true,
  allow_anonymous_ombudsman boolean not null default true,
  locale text not null default 'pt-BR',
  timezone text not null default 'America/Sao_Paulo',
  retention_policy jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tenant_domains (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  domain text not null unique,
  kind text not null check (kind in ('subdomain', 'custom')),
  verification_token text,
  verified_at timestamptz,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tenant_subscriptions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  plan_id uuid not null references public.subscription_plans(id),
  status public.subscription_status not null default 'trialing',
  started_at timestamptz not null default now(),
  current_period_ends_at timestamptz,
  gateway text,
  gateway_customer_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tenant_usage (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  users_count integer not null default 0,
  tickets_current_month integer not null default 0,
  storage_used_mb numeric(12,2) not null default 0,
  active_channels integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete restrict,
  full_name text,
  email text not null,
  phone text,
  avatar_path text,
  status public.profile_status not null default 'invited',
  job_title text,
  manager_id uuid references public.profiles(id),
  is_platform_admin boolean not null default false,
  last_sign_in_at timestamptz,
  blocked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, email)
);

create table if not exists public.permissions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  description text,
  resource text not null,
  action text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.roles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,
  name text not null,
  description text,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, name)
);

create table if not exists public.role_permissions (
  role_id uuid not null references public.roles(id) on delete cascade,
  permission_id uuid not null references public.permissions(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_id)
);

create table if not exists public.user_roles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_id uuid not null references public.roles(id) on delete cascade,
  department_id uuid,
  created_at timestamptz not null default now(),
  unique (user_id, role_id, department_id)
);

create table if not exists public.departments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  description text,
  email text,
  is_active boolean not null default true,
  business_hours jsonb not null default '{}'::jsonb,
  sla_rules jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, name)
);

do $$
begin
  alter table public.user_roles
    add constraint user_roles_department_id_fkey
    foreign key (department_id) references public.departments(id) on delete cascade;
exception when duplicate_object then null;
end $$;

create table if not exists public.department_members (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  department_id uuid not null references public.departments(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  is_manager boolean not null default false,
  created_at timestamptz not null default now(),
  unique (department_id, user_id)
);

create table if not exists public.invitations (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  email text not null,
  full_name text not null,
  role_id uuid not null references public.roles(id),
  department_id uuid references public.departments(id),
  token_hash text not null unique,
  status public.invitation_status not null default 'pending',
  invited_by uuid references public.profiles(id),
  accepted_by uuid references public.profiles(id),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete set null,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  old_values jsonb,
  new_values jsonb,
  ip_address inet,
  origin text,
  created_at timestamptz not null default now()
);

create or replace function app.current_tenant_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select p.tenant_id
  from public.profiles p
  join public.tenants t on t.id = p.tenant_id
  where p.id = auth.uid()
    and p.status = 'active'
    and t.status in ('trial', 'active')
$$;

create or replace function app.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((
    select p.is_platform_admin
    from public.profiles p
    where p.id = auth.uid()
      and p.status = 'active'
  ), false)
$$;

create or replace function app.has_permission(permission_code text, scoped_department_id uuid default null)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.user_roles ur
    join public.role_permissions rp on rp.role_id = ur.role_id
    join public.permissions p on p.id = rp.permission_id
    where ur.user_id = auth.uid()
      and ur.tenant_id = app.current_tenant_id()
      and p.code = permission_code
      and (ur.department_id is null or ur.department_id = scoped_department_id)
  )
$$;

create or replace function public.has_permission(permission_code text, scoped_department_id uuid default null)
returns boolean
language sql
stable
security invoker
set search_path = public
as $$
  select app.has_permission(permission_code, scoped_department_id)
$$;

do $$
begin
  alter table public.profiles
    add constraint profiles_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.roles
    add constraint roles_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.departments
    add constraint departments_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.user_roles
    add constraint user_roles_user_tenant_fkey
    foreign key (user_id, tenant_id) references public.profiles(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.user_roles
    add constraint user_roles_role_tenant_fkey
    foreign key (role_id, tenant_id) references public.roles(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.user_roles
    add constraint user_roles_department_tenant_fkey
    foreign key (department_id, tenant_id) references public.departments(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.department_members
    add constraint department_members_department_tenant_fkey
    foreign key (department_id, tenant_id) references public.departments(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.department_members
    add constraint department_members_user_tenant_fkey
    foreign key (user_id, tenant_id) references public.profiles(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.invitations
    add constraint invitations_role_tenant_fkey
    foreign key (role_id, tenant_id) references public.roles(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.invitations
    add constraint invitations_department_tenant_fkey
    foreign key (department_id, tenant_id) references public.departments(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.invitations
    add constraint invitations_invited_by_tenant_fkey
    foreign key (invited_by, tenant_id) references public.profiles(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.invitations
    add constraint invitations_accepted_by_tenant_fkey
    foreign key (accepted_by, tenant_id) references public.profiles(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

create index if not exists tenants_status_idx on public.tenants(status);
create index if not exists profiles_tenant_idx on public.profiles(tenant_id);
create index if not exists profiles_email_idx on public.profiles(email);
create index if not exists roles_tenant_idx on public.roles(tenant_id);
create index if not exists user_roles_tenant_user_idx on public.user_roles(tenant_id, user_id);
create index if not exists departments_tenant_active_idx on public.departments(tenant_id, is_active);
create index if not exists department_members_tenant_idx on public.department_members(tenant_id, department_id);
create index if not exists invitations_tenant_email_idx on public.invitations(tenant_id, email);
create index if not exists audit_logs_tenant_created_idx on public.audit_logs(tenant_id, created_at desc);

drop trigger if exists set_subscription_plans_updated_at on public.subscription_plans;
create trigger set_subscription_plans_updated_at before update on public.subscription_plans
for each row execute function app.set_updated_at();

drop trigger if exists set_tenants_updated_at on public.tenants;
create trigger set_tenants_updated_at before update on public.tenants
for each row execute function app.set_updated_at();

drop trigger if exists set_tenant_settings_updated_at on public.tenant_settings;
create trigger set_tenant_settings_updated_at before update on public.tenant_settings
for each row execute function app.set_updated_at();

drop trigger if exists set_roles_updated_at on public.roles;
create trigger set_roles_updated_at before update on public.roles
for each row execute function app.set_updated_at();

drop trigger if exists set_profiles_updated_at on public.profiles;
create trigger set_profiles_updated_at before update on public.profiles
for each row execute function app.set_updated_at();

drop trigger if exists set_departments_updated_at on public.departments;
create trigger set_departments_updated_at before update on public.departments
for each row execute function app.set_updated_at();

drop trigger if exists set_invitations_updated_at on public.invitations;
create trigger set_invitations_updated_at before update on public.invitations
for each row execute function app.set_updated_at();

alter table public.subscription_plans enable row level security;
alter table public.tenants enable row level security;
alter table public.tenant_settings enable row level security;
alter table public.tenant_domains enable row level security;
alter table public.tenant_subscriptions enable row level security;
alter table public.tenant_usage enable row level security;
alter table public.profiles enable row level security;
alter table public.roles enable row level security;
alter table public.permissions enable row level security;
alter table public.role_permissions enable row level security;
alter table public.user_roles enable row level security;
alter table public.departments enable row level security;
alter table public.department_members enable row level security;
alter table public.invitations enable row level security;
alter table public.audit_logs enable row level security;

create policy subscription_plans_select_active on public.subscription_plans
  for select to authenticated using (is_active or app.is_platform_admin());

create policy subscription_plans_manage_platform_admin on public.subscription_plans
  using (app.is_platform_admin())
  with check (app.is_platform_admin());

create policy tenants_select_own on public.tenants
  for select using (id = app.current_tenant_id() or app.is_platform_admin());

create policy tenants_update_manage on public.tenants
  for update using (
    (id = app.current_tenant_id() and app.has_permission('tenant.manage'))
    or app.is_platform_admin()
  )
  with check (
    (id = app.current_tenant_id() and app.has_permission('tenant.manage'))
    or app.is_platform_admin()
  );

create policy tenant_settings_select_own on public.tenant_settings
  for select using (tenant_id = app.current_tenant_id() or app.is_platform_admin());

create policy tenant_settings_manage on public.tenant_settings
  using (
    (tenant_id = app.current_tenant_id() and app.has_permission('tenant.manage'))
    or app.is_platform_admin()
  )
  with check (
    (tenant_id = app.current_tenant_id() and app.has_permission('tenant.manage'))
    or app.is_platform_admin()
  );

create policy tenant_domains_select_own on public.tenant_domains
  for select using (tenant_id = app.current_tenant_id() or app.is_platform_admin());

create policy tenant_domains_manage on public.tenant_domains
  using (
    (tenant_id = app.current_tenant_id() and app.has_permission('tenant.manage'))
    or app.is_platform_admin()
  )
  with check (
    (tenant_id = app.current_tenant_id() and app.has_permission('tenant.manage'))
    or app.is_platform_admin()
  );

create policy tenant_subscriptions_select_own on public.tenant_subscriptions
  for select using (tenant_id = app.current_tenant_id() or app.is_platform_admin());

create policy tenant_usage_select_own on public.tenant_usage
  for select using (tenant_id = app.current_tenant_id() or app.is_platform_admin());

create policy profiles_select_own_tenant on public.profiles
  for select using (tenant_id = app.current_tenant_id() or app.is_platform_admin());

create policy profiles_update_manager on public.profiles
  for update using (
    (tenant_id = app.current_tenant_id() and app.has_permission('users.manage'))
    or app.is_platform_admin()
  )
  with check (tenant_id = app.current_tenant_id() or app.is_platform_admin());

create policy permissions_read_authenticated on public.permissions
  for select to authenticated using (true);

create policy roles_select_own on public.roles
  for select using (
    tenant_id = app.current_tenant_id()
    or tenant_id is null
    or app.is_platform_admin()
  );

create policy roles_manage on public.roles
  using (
    (tenant_id = app.current_tenant_id() and app.has_permission('roles.manage'))
    or app.is_platform_admin()
  )
  with check (
    (tenant_id = app.current_tenant_id() and app.has_permission('roles.manage'))
    or app.is_platform_admin()
  );

create policy role_permissions_select on public.role_permissions
  for select using (
    exists (
      select 1 from public.roles r
      where r.id = role_permissions.role_id
        and (r.tenant_id = app.current_tenant_id() or r.tenant_id is null or app.is_platform_admin())
    )
  );

create policy role_permissions_manage on public.role_permissions
  using (
    exists (
      select 1 from public.roles r
      where r.id = role_permissions.role_id
        and (
          (r.tenant_id = app.current_tenant_id() and app.has_permission('roles.manage'))
          or app.is_platform_admin()
        )
    )
  )
  with check (
    exists (
      select 1 from public.roles r
      where r.id = role_permissions.role_id
        and (
          (r.tenant_id = app.current_tenant_id() and app.has_permission('roles.manage'))
          or app.is_platform_admin()
        )
    )
  );

create policy user_roles_select_authorized on public.user_roles
  for select using (
    (
      tenant_id = app.current_tenant_id()
      and (user_id = auth.uid() or app.has_permission('users.manage'))
    )
    or app.is_platform_admin()
  );

create policy user_roles_manage on public.user_roles
  using (
    (tenant_id = app.current_tenant_id() and app.has_permission('users.manage'))
    or app.is_platform_admin()
  )
  with check (
    (tenant_id = app.current_tenant_id() and app.has_permission('users.manage'))
    or app.is_platform_admin()
  );

create policy departments_select_own on public.departments
  for select using (tenant_id = app.current_tenant_id() or app.is_platform_admin());

create policy departments_manage on public.departments
  using (
    (tenant_id = app.current_tenant_id() and app.has_permission('departments.manage'))
    or app.is_platform_admin()
  )
  with check (
    (tenant_id = app.current_tenant_id() and app.has_permission('departments.manage'))
    or app.is_platform_admin()
  );

create policy department_members_select_own on public.department_members
  for select using (tenant_id = app.current_tenant_id() or app.is_platform_admin());

create policy department_members_manage on public.department_members
  using (
    (tenant_id = app.current_tenant_id() and app.has_permission('departments.manage'))
    or app.is_platform_admin()
  )
  with check (
    (tenant_id = app.current_tenant_id() and app.has_permission('departments.manage'))
    or app.is_platform_admin()
  );

create policy invitations_select_manage_users on public.invitations
  for select using (
    (tenant_id = app.current_tenant_id() and app.has_permission('users.manage'))
    or app.is_platform_admin()
  );

create policy invitations_manage_users on public.invitations
  using (
    (tenant_id = app.current_tenant_id() and app.has_permission('users.manage'))
    or app.is_platform_admin()
  )
  with check (
    (tenant_id = app.current_tenant_id() and app.has_permission('users.manage'))
    or app.is_platform_admin()
  );

create policy audit_logs_select_authorized on public.audit_logs
  for select using (
    (tenant_id = app.current_tenant_id() and app.has_permission('audit.view'))
    or app.is_platform_admin()
  );

create policy audit_logs_insert_own on public.audit_logs
  for insert with check (
    tenant_id = app.current_tenant_id()
    or app.is_platform_admin()
  );
