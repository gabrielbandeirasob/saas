create extension if not exists pgcrypto;

do $$
begin
  alter type public.tenant_status add value if not exists 'setup';
  alter type public.tenant_status add value if not exists 'past_due';
  alter type public.tenant_status add value if not exists 'restricted';
  alter type public.tenant_status add value if not exists 'ended';
exception when undefined_object then null;
end $$;

do $$
begin
  alter type public.subscription_status add value if not exists 'pending';
  alter type public.subscription_status add value if not exists 'incomplete';
  alter type public.subscription_status add value if not exists 'delinquent';
  alter type public.subscription_status add value if not exists 'expired';
exception when undefined_object then null;
end $$;

alter table public.subscription_plans
  add column if not exists slug text,
  add column if not exists status text not null default 'active',
  add column if not exists monthly_price_cents integer not null default 0,
  add column if not exists yearly_price_cents integer not null default 0,
  add column if not exists currency text not null default 'BRL',
  add column if not exists billing_period text not null default 'monthly',
  add column if not exists trial_days integer not null default 14,
  add column if not exists max_departments integer,
  add column if not exists max_whatsapp_numbers integer,
  add column if not exists max_email_accounts integer,
  add column if not exists max_chatbots integer,
  add column if not exists max_api_requests_month integer,
  add column if not exists max_reports_month integer,
  add column if not exists max_domains integer,
  add column if not exists display_order integer not null default 100,
  add column if not exists is_public boolean not null default true,
  add column if not exists deleted_at timestamptz;

do $$
begin
  alter table public.subscription_plans add constraint subscription_plans_slug_unique unique (slug);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.subscription_plans add constraint subscription_plans_status_check check (status in ('draft', 'active', 'archived'));
exception when duplicate_object then null;
end $$;

update public.subscription_plans
set slug = coalesce(slug, code)
where slug is null;

alter table public.subscription_plans
  alter column slug set not null;

alter table public.tenants
  add column if not exists financial_status text not null default 'ok',
  add column if not exists internal_notes text,
  add column if not exists last_seen_at timestamptz,
  add column if not exists grace_until timestamptz,
  add column if not exists suspended_at timestamptz,
  add column if not exists cancelled_at timestamptz,
  add column if not exists ended_at timestamptz,
  add column if not exists readonly_at timestamptz,
  add column if not exists special_features jsonb not null default '{}'::jsonb;

do $$
begin
  alter table public.tenants add constraint tenants_financial_status_check check (financial_status in ('ok', 'trial', 'past_due', 'restricted', 'suspended', 'cancelled'));
exception when duplicate_object then null;
end $$;

alter table public.tenant_subscriptions
  add column if not exists external_id text,
  add column if not exists billing_cycle text not null default 'monthly',
  add column if not exists next_billing_at timestamptz,
  add column if not exists renewed_at timestamptz,
  add column if not exists cancelled_at timestamptz,
  add column if not exists cancel_at_period_end boolean not null default false,
  add column if not exists trial_started_at timestamptz,
  add column if not exists trial_ends_at timestamptz,
  add column if not exists grace_days integer not null default 0,
  add column if not exists amount_cents integer not null default 0,
  add column if not exists currency text not null default 'BRL',
  add column if not exists discount_cents integer not null default 0,
  add column if not exists coupon_code text,
  add column if not exists cancellation_reason text,
  add column if not exists billing_status text not null default 'ok',
  add column if not exists last_charged_at timestamptz,
  add column if not exists next_retry_at timestamptz,
  add column if not exists scheduled_plan_id uuid references public.subscription_plans(id),
  add column if not exists scheduled_change_at timestamptz,
  add column if not exists deleted_at timestamptz;

do $$
begin
  alter table public.tenant_subscriptions add constraint tenant_subscriptions_cycle_check check (billing_cycle in ('monthly', 'yearly'));
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.tenant_subscriptions add constraint tenant_subscriptions_billing_status_check check (billing_status in ('ok', 'pending', 'past_due', 'failed', 'cancelled'));
exception when duplicate_object then null;
end $$;

create unique index if not exists tenant_subscriptions_one_active_idx
  on public.tenant_subscriptions(tenant_id)
  where deleted_at is null and status::text in ('trialing', 'active', 'pending', 'past_due', 'suspended', 'incomplete');

create unique index if not exists tenant_subscriptions_external_unique
  on public.tenant_subscriptions(gateway, external_id)
  where external_id is not null;

alter table public.tenant_domains
  add column if not exists domain_type text not null default 'portal',
  add column if not exists expected_record text,
  add column if not exists certificate_status text not null default 'pending',
  add column if not exists last_checked_at timestamptz,
  add column if not exists last_error text,
  add column if not exists is_primary boolean not null default false,
  add column if not exists deleted_at timestamptz;

do $$
begin
  alter table public.tenant_domains add constraint tenant_domains_domain_type_check check (domain_type in ('portal', 'ombudsman', 'login', 'app'));
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.tenant_domains add constraint tenant_domains_status_check check (status in ('pending', 'verifying', 'verified', 'active', 'failed', 'disabled'));
exception when duplicate_object then null;
end $$;

create unique index if not exists tenant_domains_primary_unique
  on public.tenant_domains(tenant_id, domain_type)
  where is_primary and deleted_at is null;

create table if not exists public.features (
  code text primary key,
  name text not null,
  description text,
  category text not null default 'general',
  is_metered boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.plan_features (
  plan_id uuid not null references public.subscription_plans(id) on delete cascade,
  feature_code text not null references public.features(code) on delete cascade,
  enabled boolean not null default true,
  limits jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (plan_id, feature_code)
);

create table if not exists public.tenant_feature_overrides (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  feature_code text not null references public.features(code) on delete cascade,
  enabled boolean,
  limits jsonb not null default '{}'::jsonb,
  reason text not null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, feature_code)
);

create table if not exists public.subscription_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  subscription_id uuid references public.tenant_subscriptions(id) on delete set null,
  event_type text not null,
  idempotency_key text not null unique,
  effective_at timestamptz not null default now(),
  old_values jsonb not null default '{}'::jsonb,
  new_values jsonb not null default '{}'::jsonb,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.billing_customers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  gateway text not null,
  external_customer_id text,
  legal_name text,
  tax_id text,
  email text,
  phone text,
  address jsonb not null default '{}'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (tenant_id, gateway),
  unique (gateway, external_customer_id)
);

create table if not exists public.billing_coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  percent_off numeric(5,2),
  amount_off_cents integer,
  currency text not null default 'BRL',
  valid_from timestamptz not null default now(),
  valid_until timestamptz,
  max_redemptions integer,
  max_redemptions_per_tenant integer not null default 1,
  valid_plan_ids uuid[] not null default '{}'::uuid[],
  valid_cycles text[] not null default '{}'::text[],
  first_invoice_only boolean not null default false,
  duration_periods integer,
  status text not null default 'active' check (status in ('active', 'inactive', 'expired')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.billing_invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  subscription_id uuid references public.tenant_subscriptions(id) on delete set null,
  period_start timestamptz not null,
  period_end timestamptz not null,
  gross_amount_cents integer not null default 0,
  discount_amount_cents integer not null default 0,
  net_amount_cents integer not null default 0,
  tax_amount_cents integer not null default 0,
  currency text not null default 'BRL',
  due_at timestamptz,
  status text not null default 'draft' check (status in ('draft', 'open', 'pending', 'paid', 'overdue', 'cancelled', 'refunded', 'partially_paid')),
  external_url text,
  pdf_url text,
  paid_at timestamptz,
  cancelled_at timestamptz,
  external_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

create unique index if not exists billing_invoices_external_unique
  on public.billing_invoices(tenant_id, external_id)
  where external_id is not null;

create table if not exists public.billing_invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.billing_invoices(id) on delete cascade,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  description text not null,
  quantity numeric(12,2) not null default 1,
  unit_amount_cents integer not null default 0,
  total_amount_cents integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.billing_payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  invoice_id uuid references public.billing_invoices(id) on delete set null,
  subscription_id uuid references public.tenant_subscriptions(id) on delete set null,
  gateway text not null,
  external_payment_id text,
  idempotency_key text not null unique,
  amount_cents integer not null,
  currency text not null default 'BRL',
  status text not null default 'pending' check (status in ('created', 'approved', 'pending', 'rejected', 'cancelled', 'refunded', 'failed')),
  paid_at timestamptz,
  raw_payload jsonb not null default '{}'::jsonb,
  normalized_payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists billing_payments_external_unique
  on public.billing_payments(gateway, external_payment_id)
  where external_payment_id is not null;

create table if not exists public.billing_payment_attempts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  payment_id uuid references public.billing_payments(id) on delete cascade,
  gateway text not null,
  idempotency_key text not null unique,
  status text not null,
  error_code text,
  error_message text,
  attempted_at timestamptz not null default now(),
  raw_payload jsonb not null default '{}'::jsonb
);

create table if not exists public.billing_refunds (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  payment_id uuid not null references public.billing_payments(id) on delete cascade,
  gateway text not null,
  external_refund_id text,
  idempotency_key text not null unique,
  amount_cents integer not null,
  reason text,
  status text not null default 'pending',
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.billing_credits (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  subscription_id uuid references public.tenant_subscriptions(id) on delete set null,
  amount_cents integer not null,
  currency text not null default 'BRL',
  reason text not null,
  consumed_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now()
);

create table if not exists public.billing_coupon_redemptions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  coupon_id uuid not null references public.billing_coupons(id) on delete cascade,
  subscription_id uuid references public.tenant_subscriptions(id) on delete set null,
  invoice_id uuid references public.billing_invoices(id) on delete set null,
  idempotency_key text not null unique,
  redeemed_at timestamptz not null default now(),
  unique (tenant_id, coupon_id, subscription_id)
);

create table if not exists public.billing_webhook_events (
  id uuid primary key default gen_random_uuid(),
  gateway text not null,
  external_event_id text not null,
  event_type text not null,
  tenant_id uuid references public.tenants(id) on delete set null,
  signature text,
  payload_hash text not null,
  raw_payload jsonb not null,
  normalized_payload jsonb not null default '{}'::jsonb,
  status text not null default 'received' check (status in ('received', 'processing', 'processed', 'ignored', 'failed')),
  error_message text,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  retry_count integer not null default 0,
  unique (gateway, external_event_id)
);

create table if not exists public.tenant_limits (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  metric text not null,
  allowed_value numeric(14,2),
  source text not null default 'plan' check (source in ('plan', 'override', 'system')),
  period text not null default 'monthly' check (period in ('none', 'daily', 'monthly', 'yearly')),
  updated_at timestamptz not null default now(),
  unique (tenant_id, metric)
);

create table if not exists public.tenant_limit_overrides (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  metric text not null,
  allowed_value numeric(14,2),
  reason text not null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (tenant_id, metric)
);

create table if not exists public.tenant_usage_counters (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  metric text not null,
  used_value numeric(14,2) not null default 0,
  period_start timestamptz,
  period_end timestamptz,
  source text not null default 'counter',
  updated_at timestamptz not null default now(),
  unique (tenant_id, metric, period_start)
);

create table if not exists public.tenant_usage_snapshots (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  snapshot_at timestamptz not null default now(),
  metrics jsonb not null default '{}'::jsonb,
  differences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.domain_verification_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  domain_id uuid not null references public.tenant_domains(id) on delete cascade,
  status text not null,
  expected_record text,
  observed_record text,
  error_message text,
  checked_at timestamptz not null default now()
);

create table if not exists public.saas_settings (
  key text primary key,
  value jsonb not null,
  updated_by uuid references public.profiles(id),
  updated_at timestamptz not null default now()
);

create table if not exists public.saas_admin_permissions (
  code text primary key,
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

create table if not exists public.saas_admin_roles (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  is_system boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.saas_admin_role_permissions (
  role_id uuid not null references public.saas_admin_roles(id) on delete cascade,
  permission_code text not null references public.saas_admin_permissions(code) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (role_id, permission_code)
);

create table if not exists public.saas_admin_user_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_id uuid not null references public.saas_admin_roles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, role_id)
);

create table if not exists public.impersonation_sessions (
  id uuid primary key default gen_random_uuid(),
  admin_user_id uuid not null references public.profiles(id) on delete restrict,
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  target_user_id uuid references public.profiles(id) on delete set null,
  reason text not null,
  status text not null default 'active' check (status in ('active', 'ended', 'expired')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  expires_at timestamptz not null default (now() + interval '30 minutes'),
  metadata jsonb not null default '{}'::jsonb
);

create table if not exists public.platform_health_snapshots (
  id uuid primary key default gen_random_uuid(),
  snapshot_at timestamptz not null default now(),
  metrics jsonb not null default '{}'::jsonb,
  status text not null default 'ok' check (status in ('ok', 'degraded', 'incident')),
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.maintenance_windows (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,
  title text not null,
  message text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  bypass_admins boolean not null default true,
  bypass_platform_admins boolean not null default true,
  status text not null default 'scheduled' check (status in ('scheduled', 'active', 'completed', 'cancelled')),
  created_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.saas_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_profile_id uuid references public.profiles(id) on delete set null,
  tenant_id uuid references public.tenants(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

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
  );
$$;

create or replace function public.has_saas_permission(permission_code text)
returns boolean
language sql
stable
as $$
  select app.has_saas_permission(permission_code);
$$;

create or replace function app.subscription_price_cents(plan_id uuid, cycle text)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select case
    when cycle = 'yearly' then yearly_price_cents
    else monthly_price_cents
  end
  from public.subscription_plans
  where id = plan_id and status = 'active' and deleted_at is null;
$$;

create or replace function app.normalize_domain(raw_domain text)
returns text
language sql
immutable
as $$
  select regexp_replace(lower(trim(both from raw_domain)), '^https?://|/.*$', '', 'g');
$$;

create or replace function app.apply_plan_limits(target_tenant_id uuid)
returns void
language plpgsql
security definer
set search_path = public, app
as $$
declare
  active_subscription record;
begin
  select ts.*, sp.max_users, sp.max_tickets_month, sp.max_storage_mb, sp.max_channels,
         sp.max_departments, sp.max_whatsapp_numbers, sp.max_email_accounts, sp.max_chatbots,
         sp.max_api_requests_month, sp.max_reports_month, sp.max_domains
    into active_subscription
  from public.tenant_subscriptions ts
  join public.subscription_plans sp on sp.id = ts.plan_id
  where ts.tenant_id = target_tenant_id
    and ts.deleted_at is null
  order by ts.created_at desc
  limit 1;

  if active_subscription.tenant_id is null then
    return;
  end if;

  insert into public.tenant_limits (tenant_id, metric, allowed_value, source, period)
  values
    (target_tenant_id, 'users_active', active_subscription.max_users, 'plan', 'none'),
    (target_tenant_id, 'tickets_month', active_subscription.max_tickets_month, 'plan', 'monthly'),
    (target_tenant_id, 'storage_mb', active_subscription.max_storage_mb, 'plan', 'none'),
    (target_tenant_id, 'channels', active_subscription.max_channels, 'plan', 'none'),
    (target_tenant_id, 'departments', active_subscription.max_departments, 'plan', 'none'),
    (target_tenant_id, 'whatsapp_numbers', active_subscription.max_whatsapp_numbers, 'plan', 'none'),
    (target_tenant_id, 'email_accounts', active_subscription.max_email_accounts, 'plan', 'none'),
    (target_tenant_id, 'chatbots', active_subscription.max_chatbots, 'plan', 'none'),
    (target_tenant_id, 'api_requests_month', active_subscription.max_api_requests_month, 'plan', 'monthly'),
    (target_tenant_id, 'reports_month', active_subscription.max_reports_month, 'plan', 'monthly'),
    (target_tenant_id, 'domains', active_subscription.max_domains, 'plan', 'none')
  on conflict (tenant_id, metric) do update
    set allowed_value = excluded.allowed_value,
        source = 'plan',
        period = excluded.period,
        updated_at = now()
  where public.tenant_limits.source = 'plan';
end;
$$;

create or replace function app.reconcile_tenant_usage(target_tenant_id uuid)
returns void
language plpgsql
security definer
set search_path = public, app
as $$
declare
  month_start timestamptz := date_trunc('month', now());
  users_count numeric;
  tickets_month numeric;
  departments_count numeric;
  email_count numeric;
  whatsapp_count numeric;
  domains_count numeric;
begin
  select count(*) into users_count from public.profiles where tenant_id = target_tenant_id and status = 'active';
  select count(*) into tickets_month from public.tickets where tenant_id = target_tenant_id and created_at >= month_start;
  select count(*) into departments_count from public.departments where tenant_id = target_tenant_id and is_active;
  select count(*) into email_count from public.email_accounts where tenant_id = target_tenant_id and deleted_at is null;
  select count(*) into whatsapp_count from public.whatsapp_accounts where tenant_id = target_tenant_id and deleted_at is null;
  select count(*) into domains_count from public.tenant_domains where tenant_id = target_tenant_id and deleted_at is null;

  insert into public.tenant_usage_counters (tenant_id, metric, used_value, period_start, period_end, source)
  values
    (target_tenant_id, 'users_active', users_count, null, null, 'reconciliation'),
    (target_tenant_id, 'tickets_month', tickets_month, month_start, month_start + interval '1 month', 'reconciliation'),
    (target_tenant_id, 'departments', departments_count, null, null, 'reconciliation'),
    (target_tenant_id, 'email_accounts', email_count, null, null, 'reconciliation'),
    (target_tenant_id, 'whatsapp_numbers', whatsapp_count, null, null, 'reconciliation'),
    (target_tenant_id, 'domains', domains_count, null, null, 'reconciliation')
  on conflict (tenant_id, metric, period_start) do update
    set used_value = excluded.used_value,
        period_end = excluded.period_end,
        source = excluded.source,
        updated_at = now();

  insert into public.tenant_usage_snapshots (tenant_id, metrics)
  values (target_tenant_id, jsonb_build_object(
    'users_active', users_count,
    'tickets_month', tickets_month,
    'departments', departments_count,
    'email_accounts', email_count,
    'whatsapp_numbers', whatsapp_count,
    'domains', domains_count
  ));
end;
$$;

create or replace function app.check_tenant_limit(target_tenant_id uuid, target_metric text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with limit_row as (
    select coalesce(o.allowed_value, l.allowed_value) as allowed_value,
           coalesce(o.metric, l.metric) as metric
    from public.tenant_limits l
    left join public.tenant_limit_overrides o
      on o.tenant_id = l.tenant_id
     and o.metric = l.metric
     and (o.ends_at is null or o.ends_at > now())
    where l.tenant_id = target_tenant_id and l.metric = target_metric
  ),
  usage_row as (
    select used_value
    from public.tenant_usage_counters
    where tenant_id = target_tenant_id and metric = target_metric
    order by updated_at desc
    limit 1
  )
  select jsonb_build_object(
    'metric', target_metric,
    'allowed', limit_row.allowed_value,
    'used', coalesce(usage_row.used_value, 0),
    'blocked', limit_row.allowed_value is not null and coalesce(usage_row.used_value, 0) >= limit_row.allowed_value
  )
  from limit_row
  left join usage_row on true;
$$;

create or replace function app.reconcile_all_tenant_usage()
returns void
language plpgsql
security definer
set search_path = public, app
as $$
declare
  tenant_row record;
begin
  for tenant_row in select id from public.tenants where status <> 'ended'
  loop
    perform app.apply_plan_limits(tenant_row.id);
    perform app.reconcile_tenant_usage(tenant_row.id);
  end loop;
end;
$$;

drop trigger if exists set_plan_features_updated_at on public.plan_features;
create trigger set_plan_features_updated_at before update on public.plan_features
  for each row execute function app.set_updated_at();
drop trigger if exists set_tenant_feature_overrides_updated_at on public.tenant_feature_overrides;
create trigger set_tenant_feature_overrides_updated_at before update on public.tenant_feature_overrides
  for each row execute function app.set_updated_at();
drop trigger if exists set_billing_customers_updated_at on public.billing_customers;
create trigger set_billing_customers_updated_at before update on public.billing_customers
  for each row execute function app.set_updated_at();
drop trigger if exists set_billing_coupons_updated_at on public.billing_coupons;
create trigger set_billing_coupons_updated_at before update on public.billing_coupons
  for each row execute function app.set_updated_at();
drop trigger if exists set_billing_invoices_updated_at on public.billing_invoices;
create trigger set_billing_invoices_updated_at before update on public.billing_invoices
  for each row execute function app.set_updated_at();
drop trigger if exists set_billing_payments_updated_at on public.billing_payments;
create trigger set_billing_payments_updated_at before update on public.billing_payments
  for each row execute function app.set_updated_at();
drop trigger if exists set_saas_admin_roles_updated_at on public.saas_admin_roles;
create trigger set_saas_admin_roles_updated_at before update on public.saas_admin_roles
  for each row execute function app.set_updated_at();
drop trigger if exists set_maintenance_windows_updated_at on public.maintenance_windows;
create trigger set_maintenance_windows_updated_at before update on public.maintenance_windows
  for each row execute function app.set_updated_at();

create index if not exists plan_features_feature_idx on public.plan_features(feature_code);
create index if not exists tenant_feature_overrides_tenant_idx on public.tenant_feature_overrides(tenant_id);
create index if not exists billing_invoices_tenant_status_idx on public.billing_invoices(tenant_id, status, due_at);
create index if not exists billing_payments_tenant_status_idx on public.billing_payments(tenant_id, status, created_at desc);
create index if not exists billing_webhook_events_status_idx on public.billing_webhook_events(gateway, status, received_at desc);
create index if not exists tenant_usage_counters_metric_idx on public.tenant_usage_counters(tenant_id, metric, updated_at desc);
create index if not exists tenant_limits_metric_idx on public.tenant_limits(tenant_id, metric);
create index if not exists impersonation_sessions_active_idx on public.impersonation_sessions(admin_user_id, status, expires_at);
create index if not exists saas_audit_logs_created_idx on public.saas_audit_logs(created_at desc);

alter table public.features enable row level security;
alter table public.plan_features enable row level security;
alter table public.tenant_feature_overrides enable row level security;
alter table public.subscription_events enable row level security;
alter table public.billing_customers enable row level security;
alter table public.billing_invoices enable row level security;
alter table public.billing_invoice_items enable row level security;
alter table public.billing_payments enable row level security;
alter table public.billing_payment_attempts enable row level security;
alter table public.billing_refunds enable row level security;
alter table public.billing_credits enable row level security;
alter table public.billing_coupons enable row level security;
alter table public.billing_coupon_redemptions enable row level security;
alter table public.billing_webhook_events enable row level security;
alter table public.tenant_limits enable row level security;
alter table public.tenant_limit_overrides enable row level security;
alter table public.tenant_usage_counters enable row level security;
alter table public.tenant_usage_snapshots enable row level security;
alter table public.domain_verification_events enable row level security;
alter table public.saas_settings enable row level security;
alter table public.saas_admin_permissions enable row level security;
alter table public.saas_admin_roles enable row level security;
alter table public.saas_admin_role_permissions enable row level security;
alter table public.saas_admin_user_roles enable row level security;
alter table public.impersonation_sessions enable row level security;
alter table public.platform_health_snapshots enable row level security;
alter table public.maintenance_windows enable row level security;
alter table public.saas_audit_logs enable row level security;

create policy features_select_authenticated on public.features
  for select to authenticated using (code is not null);
create policy features_manage_saas_admin on public.features
  using (app.has_saas_permission('saas.plans.manage'))
  with check (app.has_saas_permission('saas.plans.manage'));

create policy plan_features_select_authenticated on public.plan_features
  for select to authenticated using (feature_code is not null);
create policy plan_features_manage_saas_admin on public.plan_features
  using (app.has_saas_permission('saas.plans.manage'))
  with check (app.has_saas_permission('saas.plans.manage'));

create policy tenant_feature_overrides_select_authorized on public.tenant_feature_overrides
  for select using (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.tenants.view'));
create policy tenant_feature_overrides_manage_saas_admin on public.tenant_feature_overrides
  using (app.has_saas_permission('saas.tenants.manage'))
  with check (app.has_saas_permission('saas.tenants.manage'));

create policy subscription_events_select_authorized on public.subscription_events
  for select using (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.billing.view'));
create policy subscription_events_insert_authorized on public.subscription_events
  for insert with check (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.billing.manage'));

create policy billing_customers_select_authorized on public.billing_customers
  for select using (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.billing.view'));
create policy billing_customers_manage_saas_admin on public.billing_customers
  using (app.has_saas_permission('saas.billing.manage'))
  with check (app.has_saas_permission('saas.billing.manage'));

create policy billing_invoices_select_authorized on public.billing_invoices
  for select using (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.billing.view'));
create policy billing_invoices_manage_saas_admin on public.billing_invoices
  using (app.has_saas_permission('saas.billing.manage'))
  with check (app.has_saas_permission('saas.billing.manage'));

create policy billing_invoice_items_select_authorized on public.billing_invoice_items
  for select using (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.billing.view'));
create policy billing_invoice_items_manage_saas_admin on public.billing_invoice_items
  using (app.has_saas_permission('saas.billing.manage'))
  with check (app.has_saas_permission('saas.billing.manage'));

create policy billing_payments_select_authorized on public.billing_payments
  for select using (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.billing.view'));
create policy billing_payments_manage_saas_admin on public.billing_payments
  using (app.has_saas_permission('saas.billing.manage'))
  with check (app.has_saas_permission('saas.billing.manage'));

create policy billing_attempts_select_saas_admin on public.billing_payment_attempts
  for select using (app.has_saas_permission('saas.billing.view'));
create policy billing_attempts_insert_saas_admin on public.billing_payment_attempts
  for insert with check (app.has_saas_permission('saas.billing.manage'));

create policy billing_refunds_select_authorized on public.billing_refunds
  for select using (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.billing.view'));
create policy billing_refunds_manage_saas_admin on public.billing_refunds
  using (app.has_saas_permission('saas.billing.refund'))
  with check (app.has_saas_permission('saas.billing.refund'));

create policy billing_credits_select_authorized on public.billing_credits
  for select using (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.billing.view'));
create policy billing_credits_manage_saas_admin on public.billing_credits
  using (app.has_saas_permission('saas.billing.manage'))
  with check (app.has_saas_permission('saas.billing.manage'));

create policy billing_coupons_select_authenticated on public.billing_coupons
  for select to authenticated using (status = 'active' or app.has_saas_permission('saas.billing.view'));
create policy billing_coupons_manage_saas_admin on public.billing_coupons
  using (app.has_saas_permission('saas.coupons.manage'))
  with check (app.has_saas_permission('saas.coupons.manage'));

create policy coupon_redemptions_select_authorized on public.billing_coupon_redemptions
  for select using (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.billing.view'));
create policy coupon_redemptions_insert_authorized on public.billing_coupon_redemptions
  for insert with check (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.billing.manage'));

create policy billing_webhooks_select_saas_admin on public.billing_webhook_events
  for select using (app.has_saas_permission('saas.billing.view'));
create policy billing_webhooks_manage_saas_admin on public.billing_webhook_events
  using (app.has_saas_permission('saas.billing.manage'))
  with check (app.has_saas_permission('saas.billing.manage'));

create policy tenant_limits_select_authorized on public.tenant_limits
  for select using (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.usage.view'));
create policy tenant_limits_manage_saas_admin on public.tenant_limits
  using (app.has_saas_permission('saas.tenants.manage'))
  with check (app.has_saas_permission('saas.tenants.manage'));

create policy tenant_limit_overrides_select_authorized on public.tenant_limit_overrides
  for select using (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.usage.view'));
create policy tenant_limit_overrides_manage_saas_admin on public.tenant_limit_overrides
  using (app.has_saas_permission('saas.tenants.manage'))
  with check (app.has_saas_permission('saas.tenants.manage'));

create policy tenant_usage_counters_select_authorized on public.tenant_usage_counters
  for select using (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.usage.view'));
create policy tenant_usage_counters_manage_saas_admin on public.tenant_usage_counters
  using (app.has_saas_permission('saas.usage.view'))
  with check (app.has_saas_permission('saas.usage.view'));

create policy tenant_usage_snapshots_select_authorized on public.tenant_usage_snapshots
  for select using (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.usage.view'));
create policy tenant_usage_snapshots_insert_saas_admin on public.tenant_usage_snapshots
  for insert with check (app.has_saas_permission('saas.usage.view'));

create policy domain_verification_select_authorized on public.domain_verification_events
  for select using (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.domains.manage'));
create policy domain_verification_insert_authorized on public.domain_verification_events
  for insert with check (tenant_id = app.current_tenant_id() or app.has_saas_permission('saas.domains.manage'));

create policy saas_settings_select_saas_admin on public.saas_settings
  for select using (app.has_saas_permission('saas.settings.manage') or app.has_saas_permission('saas.health.view'));
create policy saas_settings_manage_saas_admin on public.saas_settings
  using (app.has_saas_permission('saas.settings.manage'))
  with check (app.has_saas_permission('saas.settings.manage'));

create policy saas_admin_permissions_select_platform_admin on public.saas_admin_permissions
  for select using (app.is_platform_admin());
create policy saas_admin_roles_select_platform_admin on public.saas_admin_roles
  for select using (app.is_platform_admin());
create policy saas_admin_roles_manage_settings on public.saas_admin_roles
  using (app.has_saas_permission('saas.settings.manage'))
  with check (app.has_saas_permission('saas.settings.manage'));
create policy saas_admin_role_permissions_select_platform_admin on public.saas_admin_role_permissions
  for select using (app.is_platform_admin());
create policy saas_admin_role_permissions_manage_settings on public.saas_admin_role_permissions
  using (app.has_saas_permission('saas.settings.manage'))
  with check (app.has_saas_permission('saas.settings.manage'));
create policy saas_admin_user_roles_select_platform_admin on public.saas_admin_user_roles
  for select using (app.is_platform_admin());
create policy saas_admin_user_roles_manage_settings on public.saas_admin_user_roles
  using (app.has_saas_permission('saas.settings.manage'))
  with check (app.has_saas_permission('saas.settings.manage'));

create policy impersonation_select_saas_admin on public.impersonation_sessions
  for select using (admin_user_id = auth.uid() or app.has_saas_permission('saas.tenants.impersonate'));
create policy impersonation_manage_saas_admin on public.impersonation_sessions
  using (app.has_saas_permission('saas.tenants.impersonate'))
  with check (app.has_saas_permission('saas.tenants.impersonate'));

create policy platform_health_select_saas_admin on public.platform_health_snapshots
  for select using (app.has_saas_permission('saas.health.view'));
create policy platform_health_insert_saas_admin on public.platform_health_snapshots
  for insert with check (app.has_saas_permission('saas.health.view'));

create policy maintenance_select_authorized on public.maintenance_windows
  for select using (tenant_id = app.current_tenant_id() or tenant_id is null or app.has_saas_permission('saas.settings.manage'));
create policy maintenance_manage_saas_admin on public.maintenance_windows
  using (app.has_saas_permission('saas.settings.manage'))
  with check (app.has_saas_permission('saas.settings.manage'));

create policy saas_audit_select_saas_admin on public.saas_audit_logs
  for select using (app.has_saas_permission('saas.audit.view'));
create policy saas_audit_insert_saas_admin on public.saas_audit_logs
  for insert with check (app.is_platform_admin());

insert into public.saas_admin_permissions (code, name, description) values
  ('saas.tenants.view', 'Visualizar tenants', 'Listar e consultar empresas da plataforma.'),
  ('saas.tenants.manage', 'Gerenciar tenants', 'Criar, editar e ajustar empresas.'),
  ('saas.tenants.suspend', 'Suspender tenants', 'Suspender, restringir e reativar empresas.'),
  ('saas.tenants.impersonate', 'Impersonar usuarios', 'Iniciar sessoes auditadas de suporte.'),
  ('saas.plans.view', 'Visualizar planos', 'Consultar planos e recursos.'),
  ('saas.plans.manage', 'Gerenciar planos', 'Criar e editar planos e features.'),
  ('saas.billing.view', 'Visualizar cobranca', 'Consultar assinaturas, faturas e pagamentos.'),
  ('saas.billing.manage', 'Gerenciar cobranca', 'Criar checkout, ajustar assinaturas e cobranças.'),
  ('saas.billing.refund', 'Estornar pagamentos', 'Registrar estornos e creditos.'),
  ('saas.coupons.manage', 'Gerenciar cupons', 'Criar e editar cupons.'),
  ('saas.domains.manage', 'Gerenciar dominios', 'Verificar e administrar dominios.'),
  ('saas.usage.view', 'Visualizar uso', 'Consultar limites e consumo.'),
  ('saas.health.view', 'Visualizar saude', 'Consultar saude operacional da plataforma.'),
  ('saas.settings.manage', 'Gerenciar configuracoes SaaS', 'Alterar configuracoes globais.'),
  ('saas.audit.view', 'Visualizar auditoria SaaS', 'Consultar auditoria administrativa.')
on conflict (code) do update set name = excluded.name, description = excluded.description;

insert into public.saas_admin_roles (name, description, is_system)
values ('Superadministrador', 'Acesso completo ao painel SaaS.', true)
on conflict (name) do update set description = excluded.description, is_system = true;

insert into public.saas_admin_role_permissions (role_id, permission_code)
select r.id, p.code
from public.saas_admin_roles r
cross join public.saas_admin_permissions p
where r.name = 'Superadministrador'
on conflict do nothing;

insert into public.features (code, name, category, is_metered) values
  ('portal', 'Portal do cliente', 'support', false),
  ('ombudsman', 'Ouvidoria', 'support', false),
  ('tickets', 'Tickets', 'support', true),
  ('email', 'E-mail', 'channels', true),
  ('whatsapp', 'WhatsApp', 'channels', true),
  ('chatbot', 'Chatbot', 'automation', true),
  ('internal_chat', 'Chat interno', 'collaboration', false),
  ('sla', 'SLA', 'operations', false),
  ('reports', 'Relatorios', 'analytics', true),
  ('time_clock', 'Controle de ponto', 'hr', false),
  ('performance', 'Avaliacao de desempenho', 'hr', false),
  ('public_api', 'API publica', 'integrations', true),
  ('webhooks', 'Webhooks', 'integrations', true),
  ('n8n', 'n8n', 'integrations', false),
  ('white_label', 'White-label', 'branding', false),
  ('custom_domain', 'Dominio proprio', 'branding', true),
  ('pdf_export', 'Exportacao PDF', 'exports', true),
  ('xlsx_export', 'Exportacao XLSX', 'exports', true),
  ('advanced_reports', 'Relatorios avancados', 'analytics', false),
  ('advanced_audit', 'Auditoria avancada', 'security', false),
  ('priority_support', 'Suporte prioritario', 'support', false)
on conflict (code) do update set name = excluded.name, category = excluded.category, is_metered = excluded.is_metered;

insert into public.subscription_plans (
  code, slug, name, description, monthly_price_cents, yearly_price_cents, currency,
  max_users, max_tickets_month, max_storage_mb, max_channels, max_departments,
  max_whatsapp_numbers, max_email_accounts, max_chatbots, max_api_requests_month,
  max_reports_month, max_domains, display_order, is_public, features, status, is_active
) values
  ('free', 'gratuito', 'Gratuito', 'Plano inicial para validacao.', 0, 0, 'BRL', 2, 100, 256, 1, 1, 0, 1, 0, 1000, 5, 1, 10, true, '{"tickets":true,"portal":true}'::jsonb, 'active', true),
  ('basic', 'basico', 'Basico', 'Operacao pequena com canais essenciais.', 9900, 99000, 'BRL', 5, 1000, 1024, 2, 3, 1, 2, 0, 5000, 20, 1, 20, true, '{"tickets":true,"portal":true,"email":true,"sla":true}'::jsonb, 'active', true),
  ('professional', 'profissional', 'Profissional', 'Atendimento multicanal com automacao.', 29900, 299000, 'BRL', 20, 10000, 10240, 8, 10, 3, 5, 3, 50000, 100, 3, 30, true, '{"tickets":true,"portal":true,"email":true,"whatsapp":true,"chatbot":true,"sla":true,"reports":true,"public_api":true,"webhooks":true}'::jsonb, 'active', true),
  ('enterprise', 'empresarial', 'Empresarial', 'Governanca, white-label e limites ampliados.', 99900, 999000, 'BRL', 100, 100000, 102400, 30, 50, 10, 20, 10, 500000, 1000, 10, 40, true, '{"tickets":true,"portal":true,"ombudsman":true,"email":true,"whatsapp":true,"chatbot":true,"sla":true,"reports":true,"advanced_reports":true,"advanced_audit":true,"public_api":true,"webhooks":true,"n8n":true,"white_label":true,"custom_domain":true}'::jsonb, 'active', true),
  ('custom', 'personalizado', 'Personalizado', 'Contrato sob medida.', 0, 0, 'BRL', 500, 500000, 512000, 100, 100, 50, 50, 50, 2000000, 5000, 50, 50, false, '{"tickets":true,"portal":true,"ombudsman":true,"email":true,"whatsapp":true,"chatbot":true,"sla":true,"reports":true,"advanced_reports":true,"advanced_audit":true,"public_api":true,"webhooks":true,"n8n":true,"white_label":true,"custom_domain":true,"priority_support":true}'::jsonb, 'active', true)
on conflict (code) do update set
  slug = excluded.slug,
  name = excluded.name,
  description = excluded.description,
  monthly_price_cents = excluded.monthly_price_cents,
  yearly_price_cents = excluded.yearly_price_cents,
  max_users = excluded.max_users,
  max_tickets_month = excluded.max_tickets_month,
  max_storage_mb = excluded.max_storage_mb,
  max_channels = excluded.max_channels,
  max_departments = excluded.max_departments,
  max_whatsapp_numbers = excluded.max_whatsapp_numbers,
  max_email_accounts = excluded.max_email_accounts,
  max_chatbots = excluded.max_chatbots,
  max_api_requests_month = excluded.max_api_requests_month,
  max_reports_month = excluded.max_reports_month,
  max_domains = excluded.max_domains,
  display_order = excluded.display_order,
  is_public = excluded.is_public,
  features = excluded.features,
  status = excluded.status,
  is_active = excluded.is_active;

insert into public.plan_features (plan_id, feature_code, enabled)
select sp.id, f.code, coalesce((sp.features ->> f.code)::boolean, false)
from public.subscription_plans sp
cross join public.features f
where sp.code in ('free', 'basic', 'professional', 'enterprise', 'custom')
on conflict (plan_id, feature_code) do update
  set enabled = excluded.enabled,
      updated_at = now();

insert into public.saas_settings (key, value)
values
  ('platform', '{"name":"Atende SaaS","support_email":"suporte@example.com","default_currency":"BRL","default_gateway":"mercado_pago","public_signup":false,"public_plans":true}'::jsonb),
  ('billing', '{"trial_days":14,"grace_notice_days":1,"grace_restrict_days":3,"grace_suspend_days":7,"retention_days":90}'::jsonb),
  ('maintenance', '{"enabled":false,"message":"Sistema em manutencao programada."}'::jsonb)
on conflict (key) do nothing;
