create extension if not exists pgcrypto;

insert into public.permissions (code, name, resource, action)
values
  ('team.view', 'Visualizar equipe', 'team', 'view'),
  ('team.manage', 'Gerenciar equipe', 'team', 'manage'),
  ('team.view_sensitive', 'Visualizar dados sensiveis da equipe', 'team', 'view_sensitive'),
  ('team.view_subordinates', 'Visualizar subordinados', 'team', 'view_subordinates'),
  ('time_clock.use', 'Registrar ponto', 'time_clock', 'use'),
  ('time_clock.view_own', 'Visualizar proprio ponto', 'time_clock', 'view_own'),
  ('time_clock.view_team', 'Visualizar ponto da equipe', 'time_clock', 'view_team'),
  ('time_clock.manage', 'Gerenciar ponto', 'time_clock', 'manage'),
  ('time_clock.adjust', 'Solicitar ajuste de ponto', 'time_clock', 'adjust'),
  ('time_clock.approve', 'Aprovar ajustes de ponto', 'time_clock', 'approve'),
  ('time_clock.close_period', 'Fechar periodo de ponto', 'time_clock', 'close_period'),
  ('goals.view_own', 'Visualizar proprias metas', 'goals', 'view_own'),
  ('goals.view_team', 'Visualizar metas da equipe', 'goals', 'view_team'),
  ('goals.manage', 'Gerenciar metas', 'goals', 'manage'),
  ('performance.view_own', 'Visualizar propria avaliacao', 'performance', 'view_own'),
  ('performance.view_team', 'Visualizar avaliacoes da equipe', 'performance', 'view_team'),
  ('performance.manage', 'Gerenciar avaliacoes', 'performance', 'manage'),
  ('performance.evaluate', 'Preencher avaliacoes', 'performance', 'evaluate'),
  ('performance.release', 'Liberar resultado de avaliacao', 'performance', 'release'),
  ('ranking.view', 'Visualizar ranking', 'ranking', 'view'),
  ('ranking.manage', 'Gerenciar ranking', 'ranking', 'manage')
on conflict (code) do nothing;

do $$ begin
  create type public.employee_status as enum ('invited','active','away','vacation','suspended','terminated','blocked');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.work_regime as enum ('onsite','remote','hybrid','external');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.clock_entry_type as enum ('clock_in','break_start','break_end','clock_out','extra_in','extra_out');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.clock_entry_origin as enum ('web','app','admin','integration','approved_adjustment','import');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.clock_entry_status as enum ('valid','pending_review','voided','rejected');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.adjustment_status as enum ('pending','in_review','approved','rejected','cancelled');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.time_period_status as enum ('open','in_review','closed','reopened');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.absence_type as enum ('vacation','medical','license','leave','day_off','compensation','external_work','justified','unjustified');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.operational_status as enum ('online','available','in_service','on_break','away','busy','offline','out_of_hours');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.goal_status as enum ('not_started','in_progress','at_risk','achieved','exceeded','missed','cancelled');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.performance_cycle_status as enum ('draft','planned','in_progress','in_review','completed','cancelled');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.review_type as enum ('self','manager','peer','one_eighty','three_sixty','metrics','competencies');
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.development_status as enum ('planned','in_progress','completed','late','cancelled');
exception when duplicate_object then null;
end $$;

create table if not exists public.job_titles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  department_id uuid,
  default_role_id uuid,
  manager_title_id uuid,
  name text not null,
  description text,
  hierarchy_level integer not null default 1,
  suggested_permissions text[] not null default '{}',
  default_goals jsonb not null default '{}'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (tenant_id, name)
);

do $$ begin
  alter table public.job_titles add constraint job_titles_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.job_titles
    add constraint job_titles_department_tenant_fkey
    foreign key (department_id, tenant_id) references public.departments(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

create table if not exists public.employee_profiles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  profile_id uuid not null,
  job_title_id uuid,
  primary_department_id uuid,
  manager_profile_id uuid,
  display_name text,
  avatar_path text,
  work_phone text,
  employee_number text,
  admission_date date,
  termination_date date,
  status public.employee_status not null default 'active',
  timezone text not null default 'America/Sao_Paulo',
  work_location text,
  work_regime public.work_regime not null default 'hybrid',
  individual_goal jsonb not null default '{}'::jsonb,
  service_signature text,
  admin_notes text,
  sensitive_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (tenant_id, profile_id),
  unique (tenant_id, employee_number),
  check (manager_profile_id is null or manager_profile_id <> profile_id)
);

do $$ begin
  alter table public.employee_profiles add constraint employee_profiles_profile_tenant_fkey
    foreign key (profile_id, tenant_id) references public.profiles(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.employee_profiles add constraint employee_profiles_job_title_tenant_fkey
    foreign key (job_title_id, tenant_id) references public.job_titles(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

do $$ begin
  alter table public.employee_profiles add constraint employee_profiles_department_tenant_fkey
    foreign key (primary_department_id, tenant_id) references public.departments(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

create table if not exists public.employee_managers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  employee_profile_id uuid not null,
  manager_profile_id uuid not null,
  starts_on date not null default current_date,
  ends_on date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (tenant_id, employee_profile_id, manager_profile_id, starts_on),
  check (employee_profile_id <> manager_profile_id)
);

create table if not exists public.work_schedules (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  department_id uuid,
  name text not null,
  daily_minutes integer not null check (daily_minutes >= 0),
  weekly_minutes integer not null check (weekly_minutes >= 0),
  timezone text not null default 'America/Sao_Paulo',
  flexible boolean not null default false,
  hour_bank_enabled boolean not null default false,
  holiday_work_allowed boolean not null default false,
  late_tolerance_minutes integer not null default 5,
  early_leave_tolerance_minutes integer not null default 5,
  overtime_tolerance_minutes integer not null default 10,
  valid_from date,
  valid_until date,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  unique (tenant_id, name)
);

do $$ begin
  alter table public.work_schedules add constraint work_schedules_id_tenant_unique unique (id, tenant_id);
exception when duplicate_object then null;
end $$;

create table if not exists public.work_schedule_days (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  schedule_id uuid not null,
  weekday smallint not null check (weekday between 0 and 6),
  expected_start time,
  expected_end time,
  break_minutes integer not null default 0,
  expected_minutes integer not null default 0,
  is_workday boolean not null default true,
  created_at timestamptz not null default now(),
  unique (schedule_id, weekday)
);

do $$ begin
  alter table public.work_schedule_days add constraint work_schedule_days_schedule_tenant_fkey
    foreign key (schedule_id, tenant_id) references public.work_schedules(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

create table if not exists public.employee_schedule_assignments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  employee_profile_id uuid not null,
  schedule_id uuid not null,
  starts_on date not null,
  ends_on date,
  assigned_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (tenant_id, employee_profile_id, starts_on)
);

create table if not exists public.time_clock_entries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  employee_profile_id uuid not null,
  entry_type public.clock_entry_type not null,
  occurred_at timestamptz not null,
  local_date date not null,
  local_time time not null,
  timezone text not null,
  origin public.clock_entry_origin not null default 'web',
  ip_address inet,
  device_hash text,
  location jsonb,
  location_authorized boolean not null default false,
  note text,
  status public.clock_entry_status not null default 'valid',
  created_by uuid references public.profiles(id) on delete set null,
  idempotency_key text not null,
  created_at timestamptz not null default now(),
  unique (tenant_id, employee_profile_id, idempotency_key)
);

create table if not exists public.time_clock_adjustment_requests (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  employee_profile_id uuid not null,
  original_entry_id uuid,
  requested_entry_type public.clock_entry_type not null,
  requested_at timestamptz not null,
  requested_local_date date not null,
  requested_local_time time not null,
  timezone text not null,
  justification text not null,
  attachment_path text,
  status public.adjustment_status not null default 'pending',
  requested_by uuid not null references public.profiles(id) on delete cascade,
  decided_by uuid references public.profiles(id) on delete set null,
  decision_reason text,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (decided_by is null or decided_by <> requested_by)
);

create table if not exists public.time_clock_adjustment_events (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  request_id uuid not null references public.time_clock_adjustment_requests(id) on delete cascade,
  actor_profile_id uuid references public.profiles(id) on delete set null,
  event_type text not null,
  comment text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.time_clock_periods (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  employee_profile_id uuid,
  period_start date not null,
  period_end date not null,
  status public.time_period_status not null default 'open',
  version integer not null default 1,
  totals jsonb not null default '{}'::jsonb,
  closed_by uuid references public.profiles(id) on delete set null,
  closed_at timestamptz,
  reopened_by uuid references public.profiles(id) on delete set null,
  reopened_at timestamptz,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, employee_profile_id, period_start, period_end)
);

create table if not exists public.time_clock_daily_summaries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  employee_profile_id uuid not null,
  work_date date not null,
  expected_minutes integer not null default 0,
  worked_minutes integer not null default 0,
  break_minutes integer not null default 0,
  balance_minutes integer not null default 0,
  overtime_minutes integer not null default 0,
  late_minutes integer not null default 0,
  early_leave_minutes integer not null default 0,
  absence_minutes integer not null default 0,
  status text not null default 'open',
  calculation_version integer not null default 1,
  calculated_at timestamptz not null default now(),
  unique (tenant_id, employee_profile_id, work_date)
);

create table if not exists public.employee_absences (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  employee_profile_id uuid not null,
  absence_type public.absence_type not null,
  starts_on date not null,
  ends_on date not null,
  reason text,
  attachment_path text,
  status public.adjustment_status not null default 'pending',
  requested_by uuid references public.profiles(id) on delete set null,
  approved_by uuid references public.profiles(id) on delete set null,
  approved_at timestamptz,
  impacts_schedule boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_on >= starts_on)
);

create table if not exists public.operational_statuses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  employee_profile_id uuid not null,
  status public.operational_status not null default 'offline',
  source text not null default 'manual',
  message text,
  last_activity_at timestamptz,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now(),
  unique (tenant_id, employee_profile_id)
);

create table if not exists public.performance_goals (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  description text,
  goal_type text not null check (goal_type in ('individual','team','department','job_title','global')),
  indicator text not null,
  expected_value numeric not null,
  minimum_value numeric,
  excellence_value numeric,
  unit text not null default 'count',
  starts_on date not null,
  ends_on date not null,
  owner_profile_id uuid references public.profiles(id) on delete set null,
  target_department_id uuid,
  target_job_title_id uuid,
  weight numeric not null default 1,
  status public.goal_status not null default 'not_started',
  result_source text not null default 'calculated',
  calculation_method text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (ends_on >= starts_on)
);

create table if not exists public.goal_assignments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  goal_id uuid not null references public.performance_goals(id) on delete cascade,
  employee_profile_id uuid,
  department_id uuid,
  job_title_id uuid,
  created_at timestamptz not null default now(),
  unique (tenant_id, goal_id, employee_profile_id, department_id, job_title_id)
);

create table if not exists public.goal_progress (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  goal_id uuid not null references public.performance_goals(id) on delete cascade,
  employee_profile_id uuid,
  current_value numeric not null default 0,
  expected_value numeric not null,
  completion_percent numeric not null default 0,
  trend text,
  projection numeric,
  status public.goal_status not null default 'not_started',
  measured_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (tenant_id, goal_id, employee_profile_id, measured_at)
);

create table if not exists public.performance_cycles (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  description text,
  starts_on date not null,
  ends_on date not null,
  period_start date not null,
  period_end date not null,
  status public.performance_cycle_status not null default 'draft',
  instructions text,
  deadline_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  check (ends_on >= starts_on)
);

create table if not exists public.performance_competencies (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  name text not null,
  description text,
  scale_min integer not null default 1,
  scale_max integer not null default 5,
  weight numeric not null default 1,
  job_title_id uuid,
  department_id uuid,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, name)
);

create table if not exists public.performance_scale_options (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  scale_code text not null,
  value integer not null,
  label text not null,
  description text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  unique (tenant_id, scale_code, value)
);

create table if not exists public.performance_reviews (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  cycle_id uuid not null references public.performance_cycles(id) on delete cascade,
  employee_profile_id uuid not null,
  reviewer_profile_id uuid,
  review_type public.review_type not null,
  status text not null default 'draft' check (status in ('draft','submitted','released','cancelled')),
  strengths text,
  improvements text,
  development_summary text,
  final_comment text,
  score numeric,
  result_released boolean not null default false,
  submitted_at timestamptz,
  released_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (tenant_id, cycle_id, employee_profile_id, reviewer_profile_id, review_type)
);

create table if not exists public.performance_review_participants (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  cycle_id uuid not null references public.performance_cycles(id) on delete cascade,
  employee_profile_id uuid not null,
  reviewer_profile_id uuid,
  review_type public.review_type not null,
  due_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.performance_review_answers (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  review_id uuid not null references public.performance_reviews(id) on delete cascade,
  competency_id uuid references public.performance_competencies(id) on delete set null,
  score numeric,
  comment text,
  evidence text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.development_plans (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  employee_profile_id uuid not null,
  review_id uuid references public.performance_reviews(id) on delete set null,
  objective text not null,
  competency_id uuid references public.performance_competencies(id) on delete set null,
  status public.development_status not null default 'planned',
  starts_on date,
  due_on date,
  expected_result text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.development_plan_actions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  plan_id uuid not null references public.development_plans(id) on delete cascade,
  action text not null,
  responsible_profile_id uuid references public.profiles(id) on delete set null,
  due_on date,
  status public.development_status not null default 'planned',
  evidence text,
  comment text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ranking_settings (
  tenant_id uuid primary key references public.tenants(id) on delete cascade,
  is_enabled boolean not null default false,
  metrics jsonb not null default '[]'::jsonb,
  weights jsonb not null default '{}'::jsonb,
  period text not null default 'monthly',
  scope text not null default 'department',
  show_names boolean not null default false,
  show_team boolean not null default true,
  excluded_employee_ids uuid[] not null default '{}',
  minimum_sample_size integer not null default 10,
  updated_by uuid references public.profiles(id) on delete set null,
  updated_at timestamptz not null default now()
);

create table if not exists public.ranking_snapshots (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  scope text not null,
  rows jsonb not null default '[]'::jsonb,
  generated_at timestamptz not null default now(),
  created_by uuid references public.profiles(id) on delete set null,
  unique (tenant_id, period_start, period_end, scope)
);

create or replace function app.is_manager_of(manager_id uuid, employee_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  with recursive tree as (
    select ep.tenant_id, ep.profile_id, ep.manager_profile_id
    from public.employee_profiles ep
    where ep.profile_id = employee_id
      and ep.tenant_id = app.current_tenant_id()
    union all
    select manager.tenant_id, manager.profile_id, manager.manager_profile_id
    from public.employee_profiles manager
    join tree on tree.manager_profile_id = manager.profile_id
      and tree.tenant_id = manager.tenant_id
  )
  select exists (
    select 1 from tree
    where manager_profile_id = manager_id
       or profile_id = manager_id
  )
$$;

create or replace function app.prevent_employee_manager_cycle()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  cycle_found boolean;
begin
  if new.manager_profile_id is null then
    return new;
  end if;

  if new.manager_profile_id = new.profile_id then
    raise exception 'employee cannot manage themselves';
  end if;

  with recursive chain as (
    select ep.profile_id, ep.manager_profile_id
    from public.employee_profiles ep
    where ep.tenant_id = new.tenant_id
      and ep.profile_id = new.manager_profile_id
    union all
    select ep.profile_id, ep.manager_profile_id
    from public.employee_profiles ep
    join chain on ep.profile_id = chain.manager_profile_id
    where ep.tenant_id = new.tenant_id
  )
  select exists (select 1 from chain where profile_id = new.profile_id or manager_profile_id = new.profile_id)
  into cycle_found;

  if cycle_found then
    raise exception 'manager hierarchy cycle detected';
  end if;

  return new;
end;
$$;

drop trigger if exists prevent_employee_manager_cycle_trigger on public.employee_profiles;
create trigger prevent_employee_manager_cycle_trigger
before insert or update of manager_profile_id on public.employee_profiles
for each row execute function app.prevent_employee_manager_cycle();

create or replace function app.validate_clock_entry_sequence()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  last_type public.clock_entry_type;
begin
  if new.occurred_at > now() + interval '5 minutes' then
    raise exception 'future clock entries are not allowed';
  end if;

  select entry_type into last_type
  from public.time_clock_entries
  where tenant_id = new.tenant_id
    and employee_profile_id = new.employee_profile_id
    and local_date = new.local_date
    and status = 'valid'
  order by occurred_at desc
  limit 1;

  if last_type is null and new.entry_type <> 'clock_in' then
    raise exception 'first clock entry must be clock_in';
  end if;

  if last_type in ('clock_in','break_end','extra_in') and new.entry_type in ('clock_in','break_end','extra_in') then
    raise exception 'invalid consecutive work clock entries';
  end if;

  if last_type in ('break_start','clock_out','extra_out') and new.entry_type in ('break_start','clock_out','extra_out') then
    raise exception 'invalid consecutive stop clock entries';
  end if;

  return new;
end;
$$;

drop trigger if exists validate_clock_entry_sequence_trigger on public.time_clock_entries;
create trigger validate_clock_entry_sequence_trigger
before insert on public.time_clock_entries
for each row execute function app.validate_clock_entry_sequence();

drop trigger if exists set_employee_profiles_updated_at on public.employee_profiles;
create trigger set_employee_profiles_updated_at before update on public.employee_profiles
for each row execute function app.set_updated_at();
drop trigger if exists set_work_schedules_updated_at on public.work_schedules;
create trigger set_work_schedules_updated_at before update on public.work_schedules
for each row execute function app.set_updated_at();
drop trigger if exists set_performance_goals_updated_at on public.performance_goals;
create trigger set_performance_goals_updated_at before update on public.performance_goals
for each row execute function app.set_updated_at();
drop trigger if exists set_performance_cycles_updated_at on public.performance_cycles;
create trigger set_performance_cycles_updated_at before update on public.performance_cycles
for each row execute function app.set_updated_at();

create index if not exists employee_profiles_tenant_profile_idx on public.employee_profiles(tenant_id, profile_id);
create index if not exists employee_profiles_manager_idx on public.employee_profiles(tenant_id, manager_profile_id);
create index if not exists time_clock_entries_employee_day_idx on public.time_clock_entries(tenant_id, employee_profile_id, local_date, occurred_at);
create index if not exists time_clock_adjustments_status_idx on public.time_clock_adjustment_requests(tenant_id, status, created_at desc);
create index if not exists time_clock_daily_summaries_lookup_idx on public.time_clock_daily_summaries(tenant_id, employee_profile_id, work_date);
create index if not exists performance_goals_period_idx on public.performance_goals(tenant_id, starts_on, ends_on, status);
create index if not exists performance_reviews_employee_idx on public.performance_reviews(tenant_id, employee_profile_id, cycle_id);

alter table public.job_titles enable row level security;
alter table public.employee_profiles enable row level security;
alter table public.employee_managers enable row level security;
alter table public.work_schedules enable row level security;
alter table public.work_schedule_days enable row level security;
alter table public.employee_schedule_assignments enable row level security;
alter table public.time_clock_entries enable row level security;
alter table public.time_clock_adjustment_requests enable row level security;
alter table public.time_clock_adjustment_events enable row level security;
alter table public.time_clock_periods enable row level security;
alter table public.time_clock_daily_summaries enable row level security;
alter table public.employee_absences enable row level security;
alter table public.operational_statuses enable row level security;
alter table public.performance_goals enable row level security;
alter table public.goal_assignments enable row level security;
alter table public.goal_progress enable row level security;
alter table public.performance_cycles enable row level security;
alter table public.performance_competencies enable row level security;
alter table public.performance_scale_options enable row level security;
alter table public.performance_reviews enable row level security;
alter table public.performance_review_participants enable row level security;
alter table public.performance_review_answers enable row level security;
alter table public.development_plans enable row level security;
alter table public.development_plan_actions enable row level security;
alter table public.ranking_settings enable row level security;
alter table public.ranking_snapshots enable row level security;

create policy job_titles_select_authorized on public.job_titles
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('team.view') or app.has_permission('team.manage')));
create policy job_titles_manage_authorized on public.job_titles
  using ((tenant_id = app.current_tenant_id() and app.has_permission('team.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('team.manage')) or app.is_platform_admin());

create policy employee_profiles_select_authorized on public.employee_profiles
  for select using (
    tenant_id = app.current_tenant_id()
    and (
      profile_id = auth.uid()
      or app.has_permission('team.manage')
      or app.has_permission('team.view_sensitive')
      or (app.has_permission('team.view_subordinates') and app.is_manager_of(auth.uid(), profile_id))
      or app.has_permission('team.view', primary_department_id)
    )
  );
create policy employee_profiles_manage_authorized on public.employee_profiles
  using ((tenant_id = app.current_tenant_id() and app.has_permission('team.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('team.manage')) or app.is_platform_admin());

create policy employee_managers_select_authorized on public.employee_managers
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('team.view') or employee_profile_id in (select id from public.employee_profiles where profile_id = auth.uid())));
create policy employee_managers_manage_authorized on public.employee_managers
  using ((tenant_id = app.current_tenant_id() and app.has_permission('team.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('team.manage')) or app.is_platform_admin());

create policy work_schedules_select_authorized on public.work_schedules
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('team.view') or app.has_permission('time_clock.view_own')));
create policy work_schedules_manage_authorized on public.work_schedules
  using ((tenant_id = app.current_tenant_id() and app.has_permission('time_clock.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('time_clock.manage')) or app.is_platform_admin());

create policy work_schedule_days_select_authorized on public.work_schedule_days
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('team.view') or app.has_permission('time_clock.view_own')));
create policy work_schedule_days_manage_authorized on public.work_schedule_days
  using ((tenant_id = app.current_tenant_id() and app.has_permission('time_clock.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('time_clock.manage')) or app.is_platform_admin());

create policy employee_schedule_assignments_select_authorized on public.employee_schedule_assignments
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('time_clock.view_team') or app.has_permission('time_clock.view_own')));
create policy employee_schedule_assignments_manage_authorized on public.employee_schedule_assignments
  using ((tenant_id = app.current_tenant_id() and app.has_permission('time_clock.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('time_clock.manage')) or app.is_platform_admin());

create policy time_clock_entries_select_authorized on public.time_clock_entries
  for select using (
    tenant_id = app.current_tenant_id()
    and (
      app.has_permission('time_clock.manage')
      or app.has_permission('time_clock.view_team')
      or exists (select 1 from public.employee_profiles ep where ep.id = employee_profile_id and ep.profile_id = auth.uid())
    )
  );
create policy time_clock_entries_insert_own on public.time_clock_entries
  for insert with check (
    tenant_id = app.current_tenant_id()
    and (
      app.has_permission('time_clock.manage')
      or (
        app.has_permission('time_clock.use')
        and origin = 'web'
        and exists (select 1 from public.employee_profiles ep where ep.id = employee_profile_id and ep.profile_id = auth.uid())
      )
    )
  );

create policy adjustment_requests_select_authorized on public.time_clock_adjustment_requests
  for select using (
    tenant_id = app.current_tenant_id()
    and (
      requested_by = auth.uid()
      or app.has_permission('time_clock.approve')
      or app.has_permission('time_clock.manage')
    )
  );
create policy adjustment_requests_insert_own on public.time_clock_adjustment_requests
  for insert with check (
    tenant_id = app.current_tenant_id()
    and requested_by = auth.uid()
    and app.has_permission('time_clock.adjust')
  );
create policy adjustment_requests_approve_authorized on public.time_clock_adjustment_requests
  using ((tenant_id = app.current_tenant_id() and app.has_permission('time_clock.approve') and coalesce(decided_by, auth.uid()) <> requested_by) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('time_clock.approve') and coalesce(decided_by, auth.uid()) <> requested_by) or app.is_platform_admin());

create policy adjustment_events_select_authorized on public.time_clock_adjustment_events
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('time_clock.view_team') or app.has_permission('time_clock.adjust')));
create policy adjustment_events_insert_authorized on public.time_clock_adjustment_events
  for insert with check (tenant_id = app.current_tenant_id() and (app.has_permission('time_clock.adjust') or app.has_permission('time_clock.approve')));

create policy time_periods_select_authorized on public.time_clock_periods
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('time_clock.view_team') or app.has_permission('time_clock.view_own')));
create policy time_periods_manage_authorized on public.time_clock_periods
  using ((tenant_id = app.current_tenant_id() and app.has_permission('time_clock.close_period')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('time_clock.close_period')) or app.is_platform_admin());

create policy daily_summaries_select_authorized on public.time_clock_daily_summaries
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('time_clock.view_team') or app.has_permission('time_clock.view_own')));

create policy absences_select_authorized on public.employee_absences
  for select using (
    tenant_id = app.current_tenant_id()
    and (
      app.has_permission('team.view_sensitive')
      or app.has_permission('team.manage')
      or exists (select 1 from public.employee_profiles ep where ep.id = employee_profile_id and ep.profile_id = auth.uid())
    )
  );
create policy absences_manage_authorized on public.employee_absences
  using ((tenant_id = app.current_tenant_id() and app.has_permission('team.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('team.manage')) or app.is_platform_admin());

create policy operational_statuses_select_authorized on public.operational_statuses
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('team.view') or exists (select 1 from public.employee_profiles ep where ep.id = employee_profile_id and ep.profile_id = auth.uid())));
create policy operational_statuses_manage_authorized on public.operational_statuses
  using (tenant_id = app.current_tenant_id())
  with check (tenant_id = app.current_tenant_id());

create policy goals_select_authorized on public.performance_goals
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('goals.view_team') or app.has_permission('goals.manage') or app.has_permission('goals.view_own')));
create policy goals_manage_authorized on public.performance_goals
  using ((tenant_id = app.current_tenant_id() and app.has_permission('goals.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('goals.manage')) or app.is_platform_admin());

create policy goal_assignments_select_authorized on public.goal_assignments
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('goals.view_team') or app.has_permission('goals.manage') or app.has_permission('goals.view_own')));
create policy goal_assignments_manage_authorized on public.goal_assignments
  using ((tenant_id = app.current_tenant_id() and app.has_permission('goals.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('goals.manage')) or app.is_platform_admin());

create policy goal_progress_select_authorized on public.goal_progress
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('goals.view_team') or app.has_permission('goals.manage') or app.has_permission('goals.view_own')));

create policy performance_cycles_select_authorized on public.performance_cycles
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('performance.view_team') or app.has_permission('performance.view_own') or app.has_permission('performance.manage')));
create policy performance_cycles_manage_authorized on public.performance_cycles
  using ((tenant_id = app.current_tenant_id() and app.has_permission('performance.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('performance.manage')) or app.is_platform_admin());

create policy competencies_select_authorized on public.performance_competencies
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('performance.view_team') or app.has_permission('performance.view_own') or app.has_permission('performance.manage')));
create policy competencies_manage_authorized on public.performance_competencies
  using ((tenant_id = app.current_tenant_id() and app.has_permission('performance.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('performance.manage')) or app.is_platform_admin());

create policy scale_options_select_authorized on public.performance_scale_options
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('performance.view_team') or app.has_permission('performance.view_own') or app.has_permission('performance.manage')));
create policy scale_options_manage_authorized on public.performance_scale_options
  using ((tenant_id = app.current_tenant_id() and app.has_permission('performance.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('performance.manage')) or app.is_platform_admin());

create policy reviews_select_authorized on public.performance_reviews
  for select using (
    tenant_id = app.current_tenant_id()
    and (
      app.has_permission('performance.manage')
      or app.has_permission('performance.view_team')
      or reviewer_profile_id = auth.uid()
      or (result_released and exists (select 1 from public.employee_profiles ep where ep.id = employee_profile_id and ep.profile_id = auth.uid()))
    )
  );
create policy reviews_manage_authorized on public.performance_reviews
  using ((tenant_id = app.current_tenant_id() and (app.has_permission('performance.manage') or app.has_permission('performance.evaluate') or app.has_permission('performance.release'))) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and (app.has_permission('performance.manage') or app.has_permission('performance.evaluate') or app.has_permission('performance.release'))) or app.is_platform_admin());

create policy review_participants_select_authorized on public.performance_review_participants
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('performance.view_team') or app.has_permission('performance.manage') or reviewer_profile_id = auth.uid()));
create policy review_answers_select_authorized on public.performance_review_answers
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('performance.view_team'));
create policy review_answers_manage_authorized on public.performance_review_answers
  using ((tenant_id = app.current_tenant_id() and app.has_permission('performance.evaluate')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('performance.evaluate')) or app.is_platform_admin());

create policy development_plans_select_authorized on public.development_plans
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('performance.view_team') or exists (select 1 from public.employee_profiles ep where ep.id = employee_profile_id and ep.profile_id = auth.uid())));
create policy development_plans_manage_authorized on public.development_plans
  using ((tenant_id = app.current_tenant_id() and app.has_permission('performance.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('performance.manage')) or app.is_platform_admin());
create policy development_plan_actions_select_authorized on public.development_plan_actions
  for select using (tenant_id = app.current_tenant_id() and app.has_permission('performance.view_team'));
create policy development_plan_actions_manage_authorized on public.development_plan_actions
  using ((tenant_id = app.current_tenant_id() and app.has_permission('performance.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('performance.manage')) or app.is_platform_admin());

create policy ranking_settings_select_authorized on public.ranking_settings
  for select using (tenant_id = app.current_tenant_id() and (app.has_permission('ranking.view') or app.has_permission('ranking.manage')));
create policy ranking_settings_manage_authorized on public.ranking_settings
  using ((tenant_id = app.current_tenant_id() and app.has_permission('ranking.manage')) or app.is_platform_admin())
  with check ((tenant_id = app.current_tenant_id() and app.has_permission('ranking.manage')) or app.is_platform_admin());
create policy ranking_snapshots_select_authorized on public.ranking_snapshots
  for select using (
    tenant_id = app.current_tenant_id()
    and exists (select 1 from public.ranking_settings rs where rs.tenant_id = ranking_snapshots.tenant_id and rs.is_enabled)
    and app.has_permission('ranking.view')
  );
