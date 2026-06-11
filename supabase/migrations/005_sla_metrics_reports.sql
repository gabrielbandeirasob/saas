create extension if not exists pgcrypto;

insert into public.permissions (code, name, resource, action)
values
  ('sla.view', 'Visualizar SLA', 'sla', 'view'),
  ('sla.manage', 'Gerenciar SLA', 'sla', 'manage'),
  ('sla.override', 'Sobrescrever SLA', 'sla', 'override'),
  ('sla.view_all', 'Visualizar SLA de todos os departamentos', 'sla', 'view_all'),
  ('dashboard.operational', 'Visualizar dashboard operacional', 'dashboard', 'operational'),
  ('dashboard.executive', 'Visualizar dashboard executivo', 'dashboard', 'executive'),
  ('reports.create', 'Criar relatorios', 'reports', 'create'),
  ('reports.view_all_departments', 'Visualizar relatorios de todos os departamentos', 'reports', 'view_all_departments'),
  ('reports.audit', 'Auditar relatorios', 'reports', 'audit'),
  ('metrics.view_team', 'Visualizar metricas da equipe', 'metrics', 'view_team'),
  ('metrics.view_individual', 'Visualizar metricas individuais', 'metrics', 'view_individual')
on conflict (code) do nothing;

do $$ begin
  create type public.sla_target_type as enum (
    'first_response',
    'next_response',
    'resolution',
    'customer_return',
    'internal_analysis',
    'ombudsman'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.sla_state as enum (
    'not_started',
    'running',
    'paused',
    'within_deadline',
    'at_risk',
    'breached',
    'fulfilled',
    'cancelled',
    'not_applicable'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.sla_event_type as enum (
    'created',
    'policy_selected',
    'started',
    'paused',
    'resumed',
    'fulfilled',
    'breached',
    'recalculated',
    'overridden',
    'cancelled',
    'escalated'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.background_job_status as enum (
    'pending',
    'processing',
    'completed',
    'failed',
    'cancelled'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.report_request_status as enum (
    'pending',
    'processing',
    'completed',
    'failed',
    'expired',
    'cancelled'
  );
exception when duplicate_object then null;
end $$;

create table if not exists public.business_calendars (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  department_id uuid,
  name text not null,
  timezone text not null default 'America/Sao_Paulo',
  is_24x7 boolean not null default false,
  is_active boolean not null default true,
  valid_from date,
  valid_until date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (tenant_id, name)
);

do $$ begin
  alter table public.business_calendars
    add constraint business_calendars_department_tenant_fkey
    foreign key (department_id, tenant_id) references public.departments(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.business_calendars
    add constraint business_calendars_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

create table if not exists public.business_calendar_schedules (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  calendar_id uuid not null,
  weekday smallint not null check (weekday between 0 and 6),
  starts_at time,
  ends_at time,
  is_closed boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  check (is_closed or (starts_at is not null and ends_at is not null and starts_at < ends_at))
);

do $$ begin
  alter table public.business_calendar_schedules
    add constraint business_calendar_schedules_calendar_tenant_fkey
    foreign key (calendar_id, tenant_id) references public.business_calendars(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

create table if not exists public.holidays (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,
  name text not null,
  holiday_date date not null,
  scope text not null check (scope in ('national','state','city','company','optional','special')),
  country_code text default 'BR',
  state_code text,
  city_name text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, holiday_date, name)
);

create table if not exists public.business_calendar_exceptions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  calendar_id uuid not null,
  holiday_id uuid references public.holidays(id) on delete set null,
  exception_date date not null,
  name text not null,
  is_closed boolean not null default true,
  starts_at time,
  ends_at time,
  reason text,
  created_at timestamptz not null default now(),
  check (is_closed or (starts_at is not null and ends_at is not null and starts_at < ends_at))
);

do $$ begin
  alter table public.business_calendar_exceptions
    add constraint business_calendar_exceptions_calendar_tenant_fkey
    foreign key (calendar_id, tenant_id) references public.business_calendars(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

create table if not exists public.sla_policies (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  calendar_id uuid,
  department_id uuid,
  name text not null,
  description text,
  is_active boolean not null default true,
  priority_order integer not null default 100,
  category text,
  subcategory text,
  channel public.ticket_channel,
  ticket_priority public.ticket_priority,
  ticket_type text,
  customer_id uuid,
  customer_group text,
  subscription_plan_code text,
  tags text[] not null default '{}',
  pause_rules jsonb not null default '["pending","closed"]'::jsonb,
  near_breach_percent integer not null default 80 check (near_breach_percent between 1 and 99),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (tenant_id, name)
);

do $$ begin
  alter table public.sla_policies
    add constraint sla_policies_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.sla_policies
    add constraint sla_policies_calendar_tenant_fkey
    foreign key (calendar_id, tenant_id) references public.business_calendars(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.sla_policies
    add constraint sla_policies_department_tenant_fkey
    foreign key (department_id, tenant_id) references public.departments(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

create table if not exists public.sla_policy_conditions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  policy_id uuid not null,
  field text not null,
  operator text not null check (operator in ('equals','in','contains','is_empty','is_not_empty')),
  value jsonb not null default 'null'::jsonb,
  created_at timestamptz not null default now()
);

do $$ begin
  alter table public.sla_policy_conditions
    add constraint sla_policy_conditions_policy_tenant_fkey
    foreign key (policy_id, tenant_id) references public.sla_policies(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

create table if not exists public.sla_targets (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  policy_id uuid not null,
  target_type public.sla_target_type not null,
  duration_minutes integer not null check (duration_minutes > 0),
  warning_percent integer not null default 80 check (warning_percent between 1 and 99),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (policy_id, target_type)
);

do $$ begin
  alter table public.sla_targets
    add constraint sla_targets_policy_tenant_fkey
    foreign key (policy_id, tenant_id) references public.sla_policies(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.sla_targets
    add constraint sla_targets_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

create table if not exists public.ticket_sla_instances (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  ticket_id uuid not null,
  policy_id uuid,
  target_id uuid,
  target_type public.sla_target_type not null,
  state public.sla_state not null default 'not_started',
  starts_at timestamptz,
  due_at timestamptz,
  consumed_minutes integer not null default 0,
  remaining_minutes integer,
  duration_minutes integer,
  progress_percent numeric(5,2) not null default 0,
  pause_reason text,
  paused_at timestamptz,
  resumed_at timestamptz,
  breached_at timestamptz,
  fulfilled_at timestamptz,
  last_checked_at timestamptz,
  selected_policy_snapshot jsonb not null default '{}'::jsonb,
  recalculation_version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, ticket_id, target_type)
);

do $$ begin
  alter table public.ticket_sla_instances
    add constraint ticket_sla_instances_ticket_tenant_fkey
    foreign key (ticket_id, tenant_id) references public.tickets(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.ticket_sla_instances
    add constraint ticket_sla_instances_policy_tenant_fkey
    foreign key (policy_id, tenant_id) references public.sla_policies(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.ticket_sla_instances
    add constraint ticket_sla_instances_target_tenant_fkey
    foreign key (target_id, tenant_id) references public.sla_targets(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

create table if not exists public.ticket_sla_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  instance_id uuid not null references public.ticket_sla_instances(id) on delete cascade,
  ticket_id uuid not null,
  event_type public.sla_event_type not null,
  actor_profile_id uuid,
  reason text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.sla_escalation_rules (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  policy_id uuid not null,
  target_type public.sla_target_type,
  threshold_percent integer check (threshold_percent between 1 and 200),
  threshold_minutes integer,
  action_type text not null check (action_type in ('notify','assign_department','assign_user','raise_priority','webhook')),
  recipient_kind text check (recipient_kind in ('assignee','supervisor','manager','user','department')),
  department_id uuid,
  profile_id uuid,
  channel text not null default 'system',
  new_priority public.ticket_priority,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (threshold_percent is not null or threshold_minutes is not null)
);

do $$ begin
  alter table public.sla_escalation_rules
    add constraint sla_escalation_rules_policy_tenant_fkey
    foreign key (policy_id, tenant_id) references public.sla_policies(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

create table if not exists public.sla_escalation_executions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  rule_id uuid not null references public.sla_escalation_rules(id) on delete cascade,
  instance_id uuid not null references public.ticket_sla_instances(id) on delete cascade,
  ticket_id uuid not null,
  action_type text not null,
  status text not null default 'pending' check (status in ('pending','completed','failed','skipped')),
  idempotency_key text not null unique,
  error_message text,
  executed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.background_jobs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,
  job_type text not null,
  status public.background_job_status not null default 'pending',
  payload jsonb not null default '{}'::jsonb,
  idempotency_key text not null unique,
  locked_at timestamptz,
  locked_by text,
  attempts_count integer not null default 0,
  max_attempts integer not null default 3,
  last_error text,
  scheduled_at timestamptz not null default now(),
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.job_attempts (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid references public.tenants(id) on delete cascade,
  job_id uuid not null references public.background_jobs(id) on delete cascade,
  attempt_number integer not null,
  status public.background_job_status not null,
  error_message text,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  metadata jsonb not null default '{}'::jsonb
);

create table if not exists public.metric_snapshots (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  snapshot_type text not null check (snapshot_type in ('operational','executive','sla','reports')),
  period_start timestamptz not null,
  period_end timestamptz not null,
  timezone text not null default 'America/Sao_Paulo',
  filters jsonb not null default '{}'::jsonb,
  metrics jsonb not null default '{}'::jsonb,
  comparison_metrics jsonb not null default '{}'::jsonb,
  generated_by uuid references public.profiles(id) on delete set null,
  generated_at timestamptz not null default now(),
  expires_at timestamptz,
  unique (tenant_id, snapshot_type, period_start, period_end, filters)
);

create table if not exists public.report_templates (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  owner_profile_id uuid references public.profiles(id) on delete set null,
  name text not null,
  report_type text not null,
  columns jsonb not null default '[]'::jsonb,
  filters jsonb not null default '{}'::jsonb,
  sort_by jsonb not null default '[]'::jsonb,
  group_by jsonb not null default '[]'::jsonb,
  is_shared boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.report_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  requested_by uuid references public.profiles(id) on delete set null,
  template_id uuid references public.report_templates(id) on delete set null,
  report_type text not null,
  format text not null check (format in ('csv','xlsx','pdf')),
  status public.report_request_status not null default 'pending',
  columns jsonb not null default '[]'::jsonb,
  filters jsonb not null default '{}'::jsonb,
  period_start timestamptz,
  period_end timestamptz,
  row_limit integer not null default 5000 check (row_limit between 1 and 50000),
  idempotency_key text not null unique,
  error_message text,
  started_at timestamptz,
  completed_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.report_files (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  request_id uuid not null references public.report_requests(id) on delete cascade,
  bucket text not null default 'private-reports',
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  size_bytes bigint not null default 0,
  signed_url_expires_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '7 days'),
  unique (tenant_id, storage_path)
);

create table if not exists public.report_downloads (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  file_id uuid not null references public.report_files(id) on delete cascade,
  downloaded_by uuid references public.profiles(id) on delete set null,
  ip_address inet,
  user_agent_hash text,
  created_at timestamptz not null default now()
);

create table if not exists public.saved_filters (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  owner_profile_id uuid references public.profiles(id) on delete cascade,
  surface text not null,
  name text not null,
  filters jsonb not null default '{}'::jsonb,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, owner_profile_id, surface, name)
);

create table if not exists public.dashboard_preferences (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  owner_profile_id uuid references public.profiles(id) on delete cascade,
  dashboard_type text not null check (dashboard_type in ('operational','executive')),
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, owner_profile_id, dashboard_type)
);

create or replace function app.sla_select_policy(
  p_tenant_id uuid,
  p_department_id uuid default null,
  p_category text default null,
  p_subcategory text default null,
  p_channel public.ticket_channel default null,
  p_priority public.ticket_priority default null,
  p_ticket_type text default null
)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select sp.id
  from public.sla_policies sp
  where sp.tenant_id = p_tenant_id
    and sp.is_active
    and sp.deleted_at is null
    and (sp.department_id is null or sp.department_id = p_department_id)
    and (sp.category is null or sp.category = p_category)
    and (sp.subcategory is null or sp.subcategory = p_subcategory)
    and (sp.channel is null or sp.channel = p_channel)
    and (sp.ticket_priority is null or sp.ticket_priority = p_priority)
    and (sp.ticket_type is null or sp.ticket_type = p_ticket_type)
  order by sp.priority_order asc, sp.created_at asc
  limit 1
$$;

create or replace function app.enqueue_background_job(
  p_tenant_id uuid,
  p_job_type text,
  p_payload jsonb,
  p_idempotency_key text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_job_id uuid;
begin
  insert into public.background_jobs (tenant_id, job_type, payload, idempotency_key)
  values (p_tenant_id, p_job_type, coalesce(p_payload, '{}'::jsonb), p_idempotency_key)
  on conflict (idempotency_key) do update
    set updated_at = now()
  returning id into v_job_id;

  return v_job_id;
end;
$$;

create or replace function app.initialize_ticket_sla()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_policy_id uuid;
  v_target record;
  v_due_at timestamptz;
  v_instance_id uuid;
begin
  v_policy_id := app.sla_select_policy(
    new.tenant_id,
    new.department_id,
    new.portal_category,
    new.portal_subcategory,
    new.channel,
    new.priority,
    null
  );

  if v_policy_id is null then
    return new;
  end if;

  for v_target in
    select st.*, sp.name as policy_name, sp.near_breach_percent, sp.calendar_id
    from public.sla_targets st
    join public.sla_policies sp on sp.id = st.policy_id and sp.tenant_id = st.tenant_id
    where st.tenant_id = new.tenant_id
      and st.policy_id = v_policy_id
      and st.is_active
  loop
    v_due_at := new.created_at + make_interval(mins => v_target.duration_minutes);

    insert into public.ticket_sla_instances (
      tenant_id,
      ticket_id,
      policy_id,
      target_id,
      target_type,
      state,
      starts_at,
      due_at,
      duration_minutes,
      remaining_minutes,
      selected_policy_snapshot
    )
    values (
      new.tenant_id,
      new.id,
      v_policy_id,
      v_target.id,
      v_target.target_type,
      'running',
      new.created_at,
      v_due_at,
      v_target.duration_minutes,
      v_target.duration_minutes,
      jsonb_build_object(
        'policy_id', v_policy_id,
        'policy_name', v_target.policy_name,
        'target_type', v_target.target_type,
        'duration_minutes', v_target.duration_minutes,
        'calendar_id', v_target.calendar_id
      )
    )
    on conflict (tenant_id, ticket_id, target_type) do nothing
    returning id into v_instance_id;

    if v_instance_id is not null then
      insert into public.ticket_sla_events (tenant_id, instance_id, ticket_id, event_type, metadata)
      values (
        new.tenant_id,
        v_instance_id,
        new.id,
        'policy_selected',
        jsonb_build_object('policy_id', v_policy_id, 'target_id', v_target.id)
      );
    end if;
  end loop;

  perform app.enqueue_background_job(
    new.tenant_id,
    'sla_check',
    jsonb_build_object('ticket_id', new.id),
    'sla-check-ticket-' || new.id::text
  );

  return new;
end;
$$;

drop trigger if exists initialize_ticket_sla_on_insert on public.tickets;
create trigger initialize_ticket_sla_on_insert
after insert on public.tickets
for each row execute function app.initialize_ticket_sla();

drop trigger if exists set_business_calendars_updated_at on public.business_calendars;
create trigger set_business_calendars_updated_at before update on public.business_calendars
for each row execute function app.set_updated_at();

drop trigger if exists set_sla_policies_updated_at on public.sla_policies;
create trigger set_sla_policies_updated_at before update on public.sla_policies
for each row execute function app.set_updated_at();

drop trigger if exists set_ticket_sla_instances_updated_at on public.ticket_sla_instances;
create trigger set_ticket_sla_instances_updated_at before update on public.ticket_sla_instances
for each row execute function app.set_updated_at();

create index if not exists business_calendars_tenant_department_idx on public.business_calendars(tenant_id, department_id) where deleted_at is null;
create index if not exists business_calendar_schedules_calendar_idx on public.business_calendar_schedules(tenant_id, calendar_id, weekday);
create index if not exists business_calendar_exceptions_calendar_date_idx on public.business_calendar_exceptions(tenant_id, calendar_id, exception_date);
create index if not exists holidays_tenant_date_idx on public.holidays(tenant_id, holiday_date) where is_active;
create index if not exists sla_policies_match_idx on public.sla_policies(tenant_id, is_active, priority_order, department_id, channel, ticket_priority) where deleted_at is null;
create index if not exists sla_targets_policy_idx on public.sla_targets(tenant_id, policy_id, target_type) where is_active;
create index if not exists ticket_sla_instances_ticket_idx on public.ticket_sla_instances(tenant_id, ticket_id);
create index if not exists ticket_sla_instances_state_due_idx on public.ticket_sla_instances(tenant_id, state, due_at);
create index if not exists ticket_sla_events_ticket_idx on public.ticket_sla_events(tenant_id, ticket_id, created_at desc);
create index if not exists background_jobs_status_idx on public.background_jobs(status, scheduled_at, locked_at);
create index if not exists metric_snapshots_lookup_idx on public.metric_snapshots(tenant_id, snapshot_type, period_start, period_end);
create index if not exists report_requests_tenant_status_idx on public.report_requests(tenant_id, status, created_at desc);
create index if not exists report_files_request_idx on public.report_files(tenant_id, request_id);

alter table public.business_calendars enable row level security;
alter table public.business_calendar_schedules enable row level security;
alter table public.business_calendar_exceptions enable row level security;
alter table public.holidays enable row level security;
alter table public.sla_policies enable row level security;
alter table public.sla_policy_conditions enable row level security;
alter table public.sla_targets enable row level security;
alter table public.ticket_sla_instances enable row level security;
alter table public.ticket_sla_events enable row level security;
alter table public.sla_escalation_rules enable row level security;
alter table public.sla_escalation_executions enable row level security;
alter table public.background_jobs enable row level security;
alter table public.job_attempts enable row level security;
alter table public.metric_snapshots enable row level security;
alter table public.report_templates enable row level security;
alter table public.report_requests enable row level security;
alter table public.report_files enable row level security;
alter table public.report_downloads enable row level security;
alter table public.saved_filters enable row level security;
alter table public.dashboard_preferences enable row level security;

create policy business_calendars_select_authorized on public.business_calendars
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('sla.view', department_id) or app.has_permission('sla.manage', department_id) or app.is_platform_admin()));
create policy business_calendars_manage_authorized on public.business_calendars
  using ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage', department_id)) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage', department_id)) or app.is_platform_admin());

create policy business_calendar_schedules_select_authorized on public.business_calendar_schedules
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('sla.view'));
create policy business_calendar_schedules_manage_authorized on public.business_calendar_schedules
  using ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage')) or app.is_platform_admin());

create policy business_calendar_exceptions_select_authorized on public.business_calendar_exceptions
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('sla.view'));
create policy business_calendar_exceptions_manage_authorized on public.business_calendar_exceptions
  using ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage')) or app.is_platform_admin());

create policy holidays_select_authorized on public.holidays
  for select using (tenant_id is null or tenant_id = app.current_tenant_id() or app.is_platform_admin());
create policy holidays_manage_authorized on public.holidays
  using ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage')) or app.is_platform_admin());

create policy sla_policies_select_authorized on public.sla_policies
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('sla.view', department_id) or app.has_permission('sla.manage', department_id) or app.has_permission('sla.view_all') or app.is_platform_admin()));
create policy sla_policies_manage_authorized on public.sla_policies
  using ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage', department_id)) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage', department_id)) or app.is_platform_admin());

create policy sla_policy_conditions_select_authorized on public.sla_policy_conditions
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('sla.view'));
create policy sla_policy_conditions_manage_authorized on public.sla_policy_conditions
  using ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage')) or app.is_platform_admin());

create policy sla_targets_select_authorized on public.sla_targets
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('sla.view'));
create policy sla_targets_manage_authorized on public.sla_targets
  using ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage')) or app.is_platform_admin());

create policy ticket_sla_instances_select_authorized on public.ticket_sla_instances
  for select using (
    tenant_id = app.current_tenant_id()
    and (
      app.has_permission('sla.view_all')
      or app.has_permission('sla.view')
      or exists (
        select 1 from public.tickets t
        where t.id = ticket_sla_instances.ticket_id
          and t.tenant_id = ticket_sla_instances.tenant_id
          and app.has_permission('tickets.view', t.department_id)
      )
    )
  );
create policy ticket_sla_instances_override_authorized on public.ticket_sla_instances
  using ((tenant_id = app.current_tenant_id() and app.has_permission('sla.override')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('sla.override')) or app.is_platform_admin());

create policy ticket_sla_events_select_authorized on public.ticket_sla_events
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('sla.view') or app.has_permission('tickets.view')));
create policy ticket_sla_events_insert_authorized on public.ticket_sla_events
  for insert with check (tenant_id = app.current_tenant_id() and (app.has_permission('sla.override') or app.has_permission('tickets.reply')));

create policy sla_escalation_rules_select_authorized on public.sla_escalation_rules
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('sla.view'));
create policy sla_escalation_rules_manage_authorized on public.sla_escalation_rules
  using ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('sla.manage')) or app.is_platform_admin());

create policy sla_escalation_executions_select_authorized on public.sla_escalation_executions
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('sla.view'));

create policy background_jobs_select_authorized on public.background_jobs
  for select using ((tenant_id = app.current_tenant_id() and app.has_permission('audit.view')) or app.is_platform_admin());
create policy job_attempts_select_authorized on public.job_attempts
  for select using ((tenant_id = app.current_tenant_id() and app.has_permission('audit.view')) or app.is_platform_admin());

create policy metric_snapshots_select_authorized on public.metric_snapshots
  for select using (
    tenant_id = app.current_tenant_id()
    and (
      app.has_permission('dashboard.operational')
      or app.has_permission('dashboard.executive')
      or app.has_permission('metrics.view_team')
      or app.has_permission('metrics.view_individual')
    )
  );

create policy report_templates_select_authorized on public.report_templates
  for select using (tenant_id = app.current_tenant_id() and (is_shared or owner_profile_id = auth.uid() or app.has_permission('reports.view')));
create policy report_templates_manage_authorized on public.report_templates
  using (tenant_id = app.current_tenant_id() and (owner_profile_id = auth.uid() or app.has_permission('reports.create')))
  with check (tenant_id = app.current_tenant_id() and (owner_profile_id = auth.uid() or app.has_permission('reports.create')));

create policy report_requests_select_authorized on public.report_requests
  for select using (tenant_id = app.current_tenant_id() and (requested_by = auth.uid() or app.has_permission('reports.view') or app.has_permission('reports.audit')));
create policy report_requests_create_authorized on public.report_requests
  for insert with check (tenant_id = app.current_tenant_id() and requested_by = auth.uid() and app.has_permission('reports.create'));

create policy report_files_select_authorized on public.report_files
  for select using (
    tenant_id = app.current_tenant_id()
    and exists (
      select 1 from public.report_requests rr
      where rr.id = report_files.request_id
        and rr.tenant_id = report_files.tenant_id
        and (rr.requested_by = auth.uid() or app.has_permission('reports.view') or app.has_permission('reports.audit'))
    )
  );

create policy report_downloads_select_authorized on public.report_downloads
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('reports.audit'));
create policy report_downloads_insert_authorized on public.report_downloads
  for insert with check (tenant_id = app.current_tenant_id() and downloaded_by = auth.uid());

create policy saved_filters_select_own on public.saved_filters
  for select using (tenant_id = app.current_tenant_id() and owner_profile_id = auth.uid());
create policy saved_filters_manage_own on public.saved_filters
  using (tenant_id = app.current_tenant_id() and owner_profile_id = auth.uid())
  with check (tenant_id = app.current_tenant_id() and owner_profile_id = auth.uid());

create policy dashboard_preferences_select_own on public.dashboard_preferences
  for select using (tenant_id = app.current_tenant_id() and owner_profile_id = auth.uid());
create policy dashboard_preferences_manage_own on public.dashboard_preferences
  using (tenant_id = app.current_tenant_id() and owner_profile_id = auth.uid())
  with check (tenant_id = app.current_tenant_id() and owner_profile_id = auth.uid());
