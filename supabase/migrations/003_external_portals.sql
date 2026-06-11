do $$
begin
  alter table public.tickets
    add column public_access_token_hash text;
exception when duplicate_column then null;
end $$;

create unique index if not exists tickets_public_access_token_hash_unique
  on public.tickets(public_access_token_hash)
  where public_access_token_hash is not null;

create table if not exists public.ticket_satisfaction (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  ticket_id uuid not null,
  contact_id uuid,
  rating integer not null check (rating between 1 and 5),
  comment text,
  created_at timestamptz not null default now(),
  unique (ticket_id)
);

do $$
begin
  alter table public.ticket_satisfaction
    add constraint ticket_satisfaction_ticket_tenant_fkey
    foreign key (ticket_id, tenant_id) references public.tickets(id, tenant_id) on delete cascade;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.ticket_satisfaction
    add constraint ticket_satisfaction_contact_tenant_fkey
    foreign key (contact_id, tenant_id) references public.contacts(id, tenant_id) on delete restrict;
exception when duplicate_object then null;
end $$;

create index if not exists ticket_satisfaction_tenant_created_idx
  on public.ticket_satisfaction(tenant_id, created_at desc);

alter table public.ticket_satisfaction enable row level security;

create policy ticket_satisfaction_select_authorized on public.ticket_satisfaction
  for select using (
    tenant_id = app.current_tenant_id()
    and (
      app.has_permission('tickets.view')
      or app.has_permission('reports.view')
    )
  );

create policy ticket_satisfaction_insert_authorized on public.ticket_satisfaction
  for insert with check (
    tenant_id = app.current_tenant_id()
    and exists (
      select 1
      from public.tickets t
      where t.id = ticket_satisfaction.ticket_id
        and t.tenant_id = ticket_satisfaction.tenant_id
        and app.has_permission('tickets.reply', t.department_id)
    )
  );
