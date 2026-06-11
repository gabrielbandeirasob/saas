insert into public.subscription_plans (id, code, slug, name, description, max_users, max_tickets_month, max_storage_mb, max_channels)
values
  ('10000000-0000-0000-0000-000000000001', 'business', 'business', 'Business', 'Plano demo para desenvolvimento', 50, 10000, 10240, 8)
on conflict do nothing;

insert into public.tenants (id, name, slug, status, plan_id, trial_ends_at)
values (
  '20000000-0000-0000-0000-000000000001',
  'Empresa Demonstração',
  'empresa-demo',
  'active',
  '10000000-0000-0000-0000-000000000001',
  now() + interval '30 days'
)
on conflict do nothing;

insert into public.tenant_settings (tenant_id)
values ('20000000-0000-0000-0000-000000000001')
on conflict do nothing;

insert into public.tenant_usage (tenant_id, users_count, tickets_current_month, storage_used_mb, active_channels)
values ('20000000-0000-0000-0000-000000000001', 6, 0, 0, 0)
on conflict do nothing;

insert into public.permissions (code, name, resource, action)
values
  ('tenant.manage', 'Gerenciar empresa', 'tenant', 'manage'),
  ('users.manage', 'Gerenciar usuários', 'users', 'manage'),
  ('roles.manage', 'Gerenciar perfis', 'roles', 'manage'),
  ('departments.manage', 'Gerenciar departamentos', 'departments', 'manage'),
  ('audit.view', 'Visualizar auditoria', 'audit', 'view'),
  ('tickets.view', 'Visualizar tickets', 'tickets', 'view'),
  ('tickets.create', 'Criar tickets', 'tickets', 'create'),
  ('tickets.reply', 'Responder tickets', 'tickets', 'reply'),
  ('reports.view', 'Visualizar relatórios', 'reports', 'view'),
  ('reports.export', 'Exportar relatórios', 'reports', 'export'),
  ('sla.manage', 'Gerenciar SLA', 'sla', 'manage')
on conflict do nothing;

insert into public.roles (id, tenant_id, name, description, is_system)
values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Proprietário da empresa', 'Acesso administrativo total do tenant', true),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'Administrador da empresa', 'Administração operacional', true),
  ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001', 'Gestor', 'Gestão de equipe e relatórios', true),
  ('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001', 'Atendente', 'Atendimento e respostas', true),
  ('30000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000001', 'Ouvidoria', 'Acesso a manifestações de ouvidoria', true)
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select '30000000-0000-0000-0000-000000000001', id from public.permissions
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select '30000000-0000-0000-0000-000000000002', id
from public.permissions
where code in ('users.manage', 'roles.manage', 'departments.manage', 'audit.view', 'tickets.view', 'tickets.create', 'tickets.reply', 'reports.view', 'sla.manage')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select '30000000-0000-0000-0000-000000000003', id
from public.permissions
where code in ('departments.manage', 'tickets.view', 'tickets.reply', 'reports.view', 'audit.view')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select '30000000-0000-0000-0000-000000000004', id
from public.permissions
where code in ('tickets.view', 'tickets.create', 'tickets.reply')
on conflict do nothing;

insert into public.departments (id, tenant_id, name, description, email)
values
  ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Atendimento', 'Fila principal de atendimento', 'atendimento@demo.local'),
  ('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'Análise', 'Tratamento técnico e triagem', 'analise@demo.local'),
  ('40000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001', 'Financeiro', 'Demandas financeiras', 'financeiro@demo.local'),
  ('40000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001', 'Ouvidoria', 'Manifestações e denúncias', 'ouvidoria@demo.local'),
  ('40000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000001', 'Marketing', 'Comunicação e campanhas', 'marketing@demo.local'),
  ('40000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000001', 'Administrativo', 'Operações administrativas', 'administrativo@demo.local')
on conflict do nothing;

insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_app_meta_data,
  raw_user_meta_data
)
values (
  '50000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000000',
  'authenticated',
  'authenticated',
  'admin@demo.local',
  crypt('DevOnly!12345', gen_salt('bf')),
  now(),
  now(),
  now(),
  '{"provider":"email","providers":["email"]}'::jsonb,
  '{"full_name":"Admin Demo"}'::jsonb
)
on conflict do nothing;

insert into auth.identities (
  id,
  user_id,
  identity_data,
  provider,
  provider_id,
  last_sign_in_at,
  created_at,
  updated_at
)
values (
  '50000000-0000-0000-0000-000000000001',
  '50000000-0000-0000-0000-000000000001',
  '{"sub":"50000000-0000-0000-0000-000000000001","email":"admin@demo.local"}'::jsonb,
  'email',
  'admin@demo.local',
  now(),
  now(),
  now()
)
on conflict do nothing;

insert into public.profiles (id, tenant_id, full_name, email, status)
values (
  '50000000-0000-0000-0000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  'Admin Demo',
  'admin@demo.local',
  'active'
)
on conflict do nothing;

insert into public.user_roles (tenant_id, user_id, role_id)
values (
  '20000000-0000-0000-0000-000000000001',
  '50000000-0000-0000-0000-000000000001',
  '30000000-0000-0000-0000-000000000001'
)
on conflict do nothing;

insert into public.contacts (id, tenant_id, full_name, email, phone)
values
  ('60000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Marina Costa', 'marina@cliente.local', '+55 11 99999-0001'),
  ('60000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'Rafael Lima', 'rafael@cliente.local', '+55 21 98888-0002')
on conflict do nothing;

insert into public.tickets (
  id,
  tenant_id,
  protocol,
  subject,
  description,
  status,
  priority,
  channel,
  contact_id,
  department_id,
  assigned_to,
  created_by,
  last_message_at,
  public_access_token_hash
)
values
  (
    '70000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    'ATD-20260609-001',
    'Solicitacao de segunda via de boleto',
    'Cliente pediu reenvio do boleto e confirmacao de prazo de vencimento.',
    'open',
    'normal',
    'email',
    '60000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000001',
    '50000000-0000-0000-0000-000000000001',
    '50000000-0000-0000-0000-000000000001',
    now(),
    encode(digest('demo-public-token', 'sha256'), 'hex')
  ),
  (
    '70000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    'ATD-20260609-002',
    'Reclamacao sobre atraso no retorno',
    'Manifestacao escalada para ouvidoria por falta de resposta no prazo.',
    'pending',
    'high',
    'portal',
    '60000000-0000-0000-0000-000000000002',
    '40000000-0000-0000-0000-000000000004',
    null,
    '50000000-0000-0000-0000-000000000001',
    now(),
    encode(digest('demo-ombudsman-token', 'sha256'), 'hex')
  )
on conflict do nothing;

insert into public.ticket_messages (
  id,
  tenant_id,
  ticket_id,
  contact_id,
  sender_profile_id,
  direction,
  body,
  is_private
)
values
  (
    '80000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000001',
    '60000000-0000-0000-0000-000000000001',
    null,
    'inbound',
    'Oi, preciso da segunda via do boleto deste mes.',
    false
  ),
  (
    '80000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000001',
    null,
    '50000000-0000-0000-0000-000000000001',
    'outbound',
    'Marina, ja reenviei o boleto e deixei o vencimento confirmado.',
    false
  ),
  (
    '80000000-0000-0000-0000-000000000003',
    '20000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000002',
    '60000000-0000-0000-0000-000000000002',
    null,
    'inbound',
    'Estou aguardando retorno ha dois dias e preciso de prioridade.',
    false
  )
on conflict do nothing;

insert into public.ticket_timeline (
  id,
  tenant_id,
  ticket_id,
  actor_profile_id,
  kind,
  body
)
values
  (
    '90000000-0000-0000-0000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000001',
    '50000000-0000-0000-0000-000000000001',
    'created',
    'Ticket criado no canal E-mail.'
  ),
  (
    '90000000-0000-0000-0000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000002',
    '50000000-0000-0000-0000-000000000001',
    'created',
    'Ticket criado no portal.'
  )
on conflict do nothing;

insert into public.portal_settings (
  tenant_id,
  allow_guest_tickets,
  require_consent,
  honeypot_enabled,
  reopen_days,
  brand_name,
  welcome_text
)
values (
  '20000000-0000-0000-0000-000000000001',
  true,
  true,
  true,
  7,
  'Atende SaaS',
  'Abra e acompanhe suas solicitacoes com seguranca.'
)
on conflict do nothing;

insert into public.portal_forms (id, tenant_id, code, name)
values
  ('a1000000-0000-4000-8000-000000000001', '20000000-0000-0000-0000-000000000001', 'ticket_default', 'Solicitacao padrao'),
  ('a1000000-0000-4000-8000-000000000002', '20000000-0000-0000-0000-000000000001', 'ombudsman_default', 'Manifestacao padrao')
on conflict do nothing;

insert into public.portal_form_fields (tenant_id, form_id, code, label, field_type, is_required, sort_order)
values
  ('20000000-0000-0000-0000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'subject', 'Assunto', 'text', true, 1),
  ('20000000-0000-0000-0000-000000000001', 'a1000000-0000-4000-8000-000000000001', 'message', 'Mensagem', 'textarea', true, 2),
  ('20000000-0000-0000-0000-000000000001', 'a1000000-0000-4000-8000-000000000002', 'visibility', 'Identificacao', 'select', true, 1),
  ('20000000-0000-0000-0000-000000000001', 'a1000000-0000-4000-8000-000000000002', 'content', 'Relato', 'textarea', true, 2)
on conflict do nothing;

update public.tickets
set
  external_secret_hash = encode(digest('DEMO1234', 'sha256'), 'hex'),
  external_secret_expires_at = now() + interval '30 days',
  portal_category = coalesce(portal_category, 'solicitacao'),
  customer_urgency = coalesce(customer_urgency, priority::text)
where tenant_id = '20000000-0000-0000-0000-000000000001';

insert into public.guest_ticket_access (tenant_id, ticket_id, protocol, secret_hash, expires_at)
values
  (
    '20000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000001',
    'ATD-20260609-001',
    encode(digest('DEMO1234', 'sha256'), 'hex'),
    now() + interval '30 days'
  ),
  (
    '20000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000002',
    'ATD-20260609-002',
    encode(digest('DEMO1234', 'sha256'), 'hex'),
    now() + interval '30 days'
  )
on conflict do nothing;

insert into public.ombudsman_settings (tenant_id, allow_anonymous, allow_confidential)
values ('20000000-0000-0000-0000-000000000001', true, true)
on conflict do nothing;

insert into public.ombudsman_types (tenant_id, code, label)
values
  ('20000000-0000-0000-0000-000000000001', 'complaint', 'Reclamacao'),
  ('20000000-0000-0000-0000-000000000001', 'report', 'Denuncia'),
  ('20000000-0000-0000-0000-000000000001', 'suggestion', 'Sugestao'),
  ('20000000-0000-0000-0000-000000000001', 'compliment', 'Elogio'),
  ('20000000-0000-0000-0000-000000000001', 'request', 'Solicitacao')
on conflict do nothing;

insert into public.ombudsman_cases (
  id,
  tenant_id,
  protocol,
  type,
  visibility,
  status,
  subject,
  content,
  public_secret_hash
)
values (
  'a2000000-0000-4000-8000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  'OUV-20260610-DEMO',
  'complaint',
  'confidential',
  'received',
  'Manifestacao demo',
  'Registro demo de ouvidoria.',
  encode(digest('OUVDEMO', 'sha256'), 'hex')
)
on conflict do nothing;

insert into public.satisfaction_surveys (id, tenant_id, name, send_after_status, response_deadline_days)
values (
  'a3000000-0000-4000-8000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  'Pesquisa padrao',
  'resolved',
  15
)
on conflict do nothing;

insert into public.satisfaction_questions (tenant_id, survey_id, code, label, question_type, is_required, sort_order)
values
  ('20000000-0000-0000-0000-000000000001', 'a3000000-0000-4000-8000-000000000001', 'rating', 'Nota do atendimento', 'rating', true, 1),
  ('20000000-0000-0000-0000-000000000001', 'a3000000-0000-4000-8000-000000000001', 'solved', 'Demanda resolvida', 'boolean', true, 2),
  ('20000000-0000-0000-0000-000000000001', 'a3000000-0000-4000-8000-000000000001', 'comment', 'Comentario', 'text', false, 3)
on conflict do nothing;

insert into public.satisfaction_invitations (
  tenant_id,
  survey_id,
  ticket_id,
  contact_id,
  assigned_to,
  department_id,
  channel,
  token_hash,
  expires_at
)
values (
  '20000000-0000-0000-0000-000000000001',
  'a3000000-0000-4000-8000-000000000001',
  '70000000-0000-0000-0000-000000000001',
  '60000000-0000-0000-0000-000000000001',
  '50000000-0000-0000-0000-000000000001',
  '40000000-0000-0000-0000-000000000001',
  'portal',
  encode(digest('demo-public-token', 'sha256'), 'hex'),
  now() + interval '15 days'
)
on conflict do nothing;

insert into public.permissions (code, name, resource, action)
values
  ('sla.view', 'Visualizar SLA', 'sla', 'view'),
  ('sla.manage', 'Gerenciar SLA', 'sla', 'manage'),
  ('sla.override', 'Sobrescrever SLA', 'sla', 'override'),
  ('sla.view_all', 'Visualizar todos os SLAs', 'sla', 'view_all'),
  ('dashboard.operational', 'Dashboard operacional', 'dashboard', 'operational'),
  ('dashboard.executive', 'Dashboard executivo', 'dashboard', 'executive'),
  ('reports.create', 'Criar relatorios', 'reports', 'create'),
  ('reports.view_all_departments', 'Relatorios de todos departamentos', 'reports', 'view_all_departments'),
  ('reports.audit', 'Auditar relatorios', 'reports', 'audit'),
  ('metrics.view_team', 'Metricas da equipe', 'metrics', 'view_team'),
  ('metrics.view_individual', 'Metricas individuais', 'metrics', 'view_individual')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select '30000000-0000-0000-0000-000000000001', id
from public.permissions
where code in (
  'sla.view',
  'sla.manage',
  'sla.override',
  'sla.view_all',
  'dashboard.operational',
  'dashboard.executive',
  'reports.create',
  'reports.view_all_departments',
  'reports.audit',
  'metrics.view_team',
  'metrics.view_individual'
)
on conflict do nothing;

insert into public.permissions (code, name, resource, action)
values
  ('billing.view', 'Visualizar assinatura', 'billing', 'view'),
  ('billing.manage', 'Gerenciar assinatura', 'billing', 'manage'),
  ('billing.checkout', 'Iniciar checkout', 'billing', 'checkout'),
  ('billing.cancel', 'Cancelar assinatura', 'billing', 'cancel'),
  ('billing.view_invoices', 'Visualizar faturas', 'billing', 'view_invoices'),
  ('usage.view', 'Visualizar uso', 'usage', 'view'),
  ('domains.manage', 'Gerenciar dominios', 'domains', 'manage'),
  ('branding.manage', 'Gerenciar marca', 'branding', 'manage'),
  ('saas.tenants.view', 'SaaS visualizar tenants', 'saas', 'tenants.view'),
  ('saas.tenants.manage', 'SaaS gerenciar tenants', 'saas', 'tenants.manage'),
  ('saas.tenants.suspend', 'SaaS suspender tenants', 'saas', 'tenants.suspend'),
  ('saas.tenants.impersonate', 'SaaS impersonar usuarios', 'saas', 'tenants.impersonate'),
  ('saas.plans.view', 'SaaS visualizar planos', 'saas', 'plans.view'),
  ('saas.plans.manage', 'SaaS gerenciar planos', 'saas', 'plans.manage'),
  ('saas.billing.view', 'SaaS visualizar billing', 'saas', 'billing.view'),
  ('saas.billing.manage', 'SaaS gerenciar billing', 'saas', 'billing.manage'),
  ('saas.billing.refund', 'SaaS estornar', 'saas', 'billing.refund'),
  ('saas.coupons.manage', 'SaaS gerenciar cupons', 'saas', 'coupons.manage'),
  ('saas.domains.manage', 'SaaS gerenciar dominios', 'saas', 'domains.manage'),
  ('saas.usage.view', 'SaaS visualizar uso', 'saas', 'usage.view'),
  ('saas.health.view', 'SaaS visualizar saude', 'saas', 'health.view'),
  ('saas.settings.manage', 'SaaS gerenciar configuracoes', 'saas', 'settings.manage'),
  ('saas.audit.view', 'SaaS visualizar auditoria', 'saas', 'audit.view')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select '30000000-0000-0000-0000-000000000001', id
from public.permissions
where code in (
  'billing.view',
  'billing.manage',
  'billing.checkout',
  'billing.cancel',
  'billing.view_invoices',
  'usage.view',
  'domains.manage',
  'branding.manage',
  'saas.tenants.view',
  'saas.tenants.manage',
  'saas.tenants.suspend',
  'saas.tenants.impersonate',
  'saas.plans.view',
  'saas.plans.manage',
  'saas.billing.view',
  'saas.billing.manage',
  'saas.billing.refund',
  'saas.coupons.manage',
  'saas.domains.manage',
  'saas.usage.view',
  'saas.health.view',
  'saas.settings.manage',
  'saas.audit.view'
)
on conflict do nothing;

insert into public.business_calendars (id, tenant_id, name, timezone, is_24x7)
values (
  'b1000000-0000-4000-8000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  'Horario comercial',
  'America/Sao_Paulo',
  false
)
on conflict do nothing;

insert into public.business_calendar_schedules (tenant_id, calendar_id, weekday, starts_at, ends_at, sort_order)
values
  ('20000000-0000-0000-0000-000000000001', 'b1000000-0000-4000-8000-000000000001', 1, '08:00', '12:00', 1),
  ('20000000-0000-0000-0000-000000000001', 'b1000000-0000-4000-8000-000000000001', 1, '13:00', '18:00', 2),
  ('20000000-0000-0000-0000-000000000001', 'b1000000-0000-4000-8000-000000000001', 2, '08:00', '12:00', 1),
  ('20000000-0000-0000-0000-000000000001', 'b1000000-0000-4000-8000-000000000001', 2, '13:00', '18:00', 2),
  ('20000000-0000-0000-0000-000000000001', 'b1000000-0000-4000-8000-000000000001', 3, '08:00', '12:00', 1),
  ('20000000-0000-0000-0000-000000000001', 'b1000000-0000-4000-8000-000000000001', 3, '13:00', '18:00', 2),
  ('20000000-0000-0000-0000-000000000001', 'b1000000-0000-4000-8000-000000000001', 4, '08:00', '12:00', 1),
  ('20000000-0000-0000-0000-000000000001', 'b1000000-0000-4000-8000-000000000001', 4, '13:00', '18:00', 2),
  ('20000000-0000-0000-0000-000000000001', 'b1000000-0000-4000-8000-000000000001', 5, '08:00', '12:00', 1),
  ('20000000-0000-0000-0000-000000000001', 'b1000000-0000-4000-8000-000000000001', 5, '13:00', '18:00', 2),
  ('20000000-0000-0000-0000-000000000001', 'b1000000-0000-4000-8000-000000000001', 6, '08:00', '12:00', 1)
on conflict do nothing;

insert into public.holidays (tenant_id, name, holiday_date, scope)
values
  ('20000000-0000-0000-0000-000000000001', 'Confraternizacao Universal', '2026-01-01', 'national'),
  ('20000000-0000-0000-0000-000000000001', 'Feriado demo', '2026-06-15', 'company')
on conflict do nothing;

insert into public.sla_policies (
  id,
  tenant_id,
  calendar_id,
  name,
  description,
  priority_order,
  near_breach_percent
)
values (
  'b2000000-0000-4000-8000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  'b1000000-0000-4000-8000-000000000001',
  'Padrao atendimento',
  'Politica padrao para primeira resposta e resolucao.',
  100,
  80
)
on conflict do nothing;

insert into public.sla_targets (id, tenant_id, policy_id, target_type, duration_minutes, warning_percent)
values
  ('b3000000-0000-4000-8000-000000000001', '20000000-0000-0000-0000-000000000001', 'b2000000-0000-4000-8000-000000000001', 'first_response', 60, 80),
  ('b3000000-0000-4000-8000-000000000002', '20000000-0000-0000-0000-000000000001', 'b2000000-0000-4000-8000-000000000001', 'resolution', 480, 80)
on conflict do nothing;

insert into public.ticket_sla_instances (
  tenant_id,
  ticket_id,
  policy_id,
  target_id,
  target_type,
  state,
  starts_at,
  due_at,
  consumed_minutes,
  remaining_minutes,
  duration_minutes,
  progress_percent,
  selected_policy_snapshot
)
values
  (
    '20000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000001',
    'b2000000-0000-4000-8000-000000000001',
    'b3000000-0000-4000-8000-000000000001',
    'first_response',
    'fulfilled',
    now() - interval '2 hours',
    now() - interval '1 hour',
    45,
    0,
    60,
    100,
    '{"policy_name":"Padrao atendimento","duration_minutes":60}'::jsonb
  ),
  (
    '20000000-0000-0000-0000-000000000001',
    '70000000-0000-0000-0000-000000000002',
    'b2000000-0000-4000-8000-000000000001',
    'b3000000-0000-4000-8000-000000000002',
    'resolution',
    'at_risk',
    now() - interval '6 hours',
    now() + interval '1 hour',
    360,
    60,
    480,
    75,
    '{"policy_name":"Padrao atendimento","duration_minutes":480}'::jsonb
  )
on conflict do nothing;

insert into public.background_jobs (tenant_id, job_type, status, payload, idempotency_key)
values (
  '20000000-0000-0000-0000-000000000001',
  'sla_check',
  'pending',
  '{"source":"seed"}'::jsonb,
  'seed-sla-check-demo'
)
on conflict do nothing;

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
  ('performance.release', 'Liberar resultado', 'performance', 'release'),
  ('ranking.view', 'Visualizar ranking', 'ranking', 'view'),
  ('ranking.manage', 'Gerenciar ranking', 'ranking', 'manage')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select '30000000-0000-0000-0000-000000000001', id
from public.permissions
where code in (
  'team.view',
  'team.manage',
  'team.view_sensitive',
  'team.view_subordinates',
  'time_clock.use',
  'time_clock.view_own',
  'time_clock.view_team',
  'time_clock.manage',
  'time_clock.adjust',
  'time_clock.approve',
  'time_clock.close_period',
  'goals.view_own',
  'goals.view_team',
  'goals.manage',
  'performance.view_own',
  'performance.view_team',
  'performance.manage',
  'performance.evaluate',
  'performance.release',
  'ranking.view',
  'ranking.manage'
)
on conflict do nothing;

insert into public.job_titles (id, tenant_id, department_id, name, hierarchy_level, is_active)
values (
  'c1000000-0000-4000-8000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  '40000000-0000-0000-0000-000000000001',
  'Administrador de atendimento',
  5,
  true
)
on conflict do nothing;

insert into public.employee_profiles (
  id,
  tenant_id,
  profile_id,
  job_title_id,
  primary_department_id,
  display_name,
  employee_number,
  admission_date,
  status,
  timezone,
  work_regime
)
values (
  'c2000000-0000-4000-8000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  '50000000-0000-0000-0000-000000000001',
  'c1000000-0000-4000-8000-000000000001',
  '40000000-0000-0000-0000-000000000001',
  'Admin Demo',
  'ADM-001',
  '2026-01-01',
  'active',
  'America/Sao_Paulo',
  'hybrid'
)
on conflict do nothing;

insert into public.work_schedules (id, tenant_id, name, daily_minutes, weekly_minutes, timezone)
values (
  'c3000000-0000-4000-8000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  'Jornada padrao',
  480,
  2400,
  'America/Sao_Paulo'
)
on conflict do nothing;

insert into public.work_schedule_days (tenant_id, schedule_id, weekday, expected_start, expected_end, break_minutes, expected_minutes)
values
  ('20000000-0000-0000-0000-000000000001', 'c3000000-0000-4000-8000-000000000001', 1, '08:00', '17:00', 60, 480),
  ('20000000-0000-0000-0000-000000000001', 'c3000000-0000-4000-8000-000000000001', 2, '08:00', '17:00', 60, 480),
  ('20000000-0000-0000-0000-000000000001', 'c3000000-0000-4000-8000-000000000001', 3, '08:00', '17:00', 60, 480),
  ('20000000-0000-0000-0000-000000000001', 'c3000000-0000-4000-8000-000000000001', 4, '08:00', '17:00', 60, 480),
  ('20000000-0000-0000-0000-000000000001', 'c3000000-0000-4000-8000-000000000001', 5, '08:00', '17:00', 60, 480)
on conflict do nothing;

insert into public.employee_schedule_assignments (tenant_id, employee_profile_id, schedule_id, starts_on, assigned_by)
values (
  '20000000-0000-0000-0000-000000000001',
  'c2000000-0000-4000-8000-000000000001',
  'c3000000-0000-4000-8000-000000000001',
  '2026-01-01',
  '50000000-0000-0000-0000-000000000001'
)
on conflict do nothing;

insert into public.operational_statuses (tenant_id, employee_profile_id, status, source, updated_by)
values (
  '20000000-0000-0000-0000-000000000001',
  'c2000000-0000-4000-8000-000000000001',
  'available',
  'manual',
  '50000000-0000-0000-0000-000000000001'
)
on conflict do nothing;

insert into public.performance_goals (
  id,
  tenant_id,
  name,
  goal_type,
  indicator,
  expected_value,
  minimum_value,
  excellence_value,
  unit,
  starts_on,
  ends_on,
  owner_profile_id,
  calculation_method,
  status
)
values (
  'c4000000-0000-4000-8000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  'Resolver 100 tickets',
  'individual',
  'tickets_resolved',
  100,
  80,
  120,
  'tickets',
  '2026-01-01',
  '2026-12-31',
  '50000000-0000-0000-0000-000000000001',
  'calculated_from_tickets',
  'in_progress'
)
on conflict do nothing;

insert into public.performance_cycles (
  id,
  tenant_id,
  name,
  starts_on,
  ends_on,
  period_start,
  period_end,
  status
)
values (
  'c5000000-0000-4000-8000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  'Ciclo 2026',
  '2026-01-01',
  '2026-12-31',
  '2026-01-01',
  '2026-12-31',
  'planned'
)
on conflict do nothing;

insert into public.ranking_settings (tenant_id, is_enabled, show_names, minimum_sample_size, updated_by)
values (
  '20000000-0000-0000-0000-000000000001',
  false,
  false,
  10,
  '50000000-0000-0000-0000-000000000001'
)
on conflict do nothing;

insert into public.permissions (code, name, resource, action)
values
  ('chat.access', 'Acessar chat interno', 'chat', 'access'),
  ('chat.create_direct', 'Criar conversa individual', 'chat', 'create_direct'),
  ('chat.create_group', 'Criar grupo privado', 'chat', 'create_group'),
  ('chat.create_channel', 'Criar canal', 'chat', 'create_channel'),
  ('chat.manage_group', 'Gerenciar grupo', 'chat', 'manage_group'),
  ('chat.manage_channel', 'Gerenciar canal', 'chat', 'manage_channel'),
  ('chat.invite', 'Convidar participantes', 'chat', 'invite'),
  ('chat.remove_member', 'Remover participantes', 'chat', 'remove_member'),
  ('chat.send', 'Enviar mensagem', 'chat', 'send'),
  ('chat.edit_own', 'Editar propria mensagem', 'chat', 'edit_own'),
  ('chat.delete_own', 'Excluir propria mensagem', 'chat', 'delete_own'),
  ('chat.delete_any', 'Excluir qualquer mensagem', 'chat', 'delete_any'),
  ('chat.pin', 'Fixar mensagem', 'chat', 'pin'),
  ('chat.mention_all', 'Mencionar todos', 'chat', 'mention_all'),
  ('chat.share_ticket', 'Compartilhar ticket no chat', 'chat', 'share_ticket'),
  ('chat.forward_ticket', 'Encaminhar ticket pelo chat', 'chat', 'forward_ticket'),
  ('chat.view_presence', 'Ver presenca', 'chat', 'view_presence'),
  ('chat.moderate', 'Moderar chat', 'chat', 'moderate'),
  ('chat.view_reports', 'Ver denuncias do chat', 'chat', 'view_reports'),
  ('chat.audit', 'Auditar chat', 'chat', 'audit'),
  ('notifications.manage', 'Gerenciar notificacoes', 'notifications', 'manage')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select '30000000-0000-0000-0000-000000000001', id
from public.permissions
where code in (
  'chat.access',
  'chat.create_direct',
  'chat.create_group',
  'chat.create_channel',
  'chat.manage_group',
  'chat.manage_channel',
  'chat.invite',
  'chat.remove_member',
  'chat.send',
  'chat.edit_own',
  'chat.delete_own',
  'chat.delete_any',
  'chat.pin',
  'chat.mention_all',
  'chat.share_ticket',
  'chat.forward_ticket',
  'chat.view_presence',
  'chat.moderate',
  'chat.view_reports',
  'chat.audit',
  'notifications.manage'
)
on conflict do nothing;

insert into public.internal_conversations (
  id,
  tenant_id,
  type,
  name,
  description,
  created_by,
  department_id,
  visibility,
  is_official,
  is_readonly,
  last_message_at
)
values
  (
    'd1000000-0000-4000-8000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    'department_channel',
    'Atendimento',
    'Canal automatico do departamento de atendimento.',
    '50000000-0000-0000-0000-000000000001',
    '40000000-0000-0000-0000-000000000001',
    'department',
    true,
    false,
    now()
  ),
  (
    'd1000000-0000-4000-8000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    'private_group',
    'Escalonamentos',
    'Grupo privado para decisoes sensiveis.',
    '50000000-0000-0000-0000-000000000001',
    null,
    'private',
    false,
    false,
    now()
  )
on conflict do nothing;

insert into public.internal_channel_settings (
  conversation_id,
  tenant_id,
  department_id,
  auto_join_department,
  readonly,
  announcement_only
)
values (
  'd1000000-0000-4000-8000-000000000001',
  '20000000-0000-0000-0000-000000000001',
  '40000000-0000-0000-0000-000000000001',
  true,
  false,
  false
)
on conflict do nothing;

insert into public.internal_conversation_members (tenant_id, conversation_id, profile_id, role)
values
  ('20000000-0000-0000-0000-000000000001', 'd1000000-0000-4000-8000-000000000001', '50000000-0000-0000-0000-000000000001', 'owner'),
  ('20000000-0000-0000-0000-000000000001', 'd1000000-0000-4000-8000-000000000002', '50000000-0000-0000-0000-000000000001', 'owner')
on conflict do nothing;

insert into public.internal_messages (
  id,
  tenant_id,
  conversation_id,
  author_profile_id,
  content,
  message_type,
  delivery_status,
  is_pinned,
  idempotency_key
)
values
  (
    'd2000000-0000-4000-8000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    'd1000000-0000-4000-8000-000000000001',
    '50000000-0000-0000-0000-000000000001',
    'Bom dia. Vamos acompanhar os tickets com SLA em risco.',
    'text',
    'read',
    true,
    'seed-chat-message-1'
  ),
  (
    'd2000000-0000-4000-8000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    'd1000000-0000-4000-8000-000000000001',
    '50000000-0000-0000-0000-000000000001',
    'Ticket ATD-20260609-001 compartilhado.',
    'ticket_share',
    'sent',
    false,
    'seed-chat-message-2'
  )
on conflict do nothing;

insert into public.internal_pinned_messages (tenant_id, conversation_id, message_id, pinned_by)
values (
  '20000000-0000-0000-0000-000000000001',
  'd1000000-0000-4000-8000-000000000001',
  'd2000000-0000-4000-8000-000000000001',
  '50000000-0000-0000-0000-000000000001'
)
on conflict do nothing;

insert into public.internal_message_reactions (tenant_id, message_id, profile_id, emoji)
values (
  '20000000-0000-0000-0000-000000000001',
  'd2000000-0000-4000-8000-000000000001',
  '50000000-0000-0000-0000-000000000001',
  'like'
)
on conflict do nothing;

insert into public.internal_ticket_shares (
  tenant_id,
  conversation_id,
  message_id,
  ticket_id,
  shared_by,
  access_snapshot
)
values (
  '20000000-0000-0000-0000-000000000001',
  'd1000000-0000-4000-8000-000000000001',
  'd2000000-0000-4000-8000-000000000002',
  '70000000-0000-0000-0000-000000000001',
  '50000000-0000-0000-0000-000000000001',
  '{"department_id":"40000000-0000-0000-0000-000000000001","status":"open"}'::jsonb
)
on conflict do nothing;

insert into public.internal_message_reads (
  tenant_id,
  conversation_id,
  profile_id,
  last_read_message_id,
  last_read_at,
  unread_count
)
values (
  '20000000-0000-0000-0000-000000000001',
  'd1000000-0000-4000-8000-000000000001',
  '50000000-0000-0000-0000-000000000001',
  'd2000000-0000-4000-8000-000000000002',
  now(),
  0
)
on conflict do nothing;

insert into public.internal_presence (tenant_id, profile_id, status, manual_status, last_seen_at)
values (
  '20000000-0000-0000-0000-000000000001',
  '50000000-0000-0000-0000-000000000001',
  'online',
  'online',
  now()
)
on conflict do nothing;

insert into public.internal_notifications (
  tenant_id,
  profile_id,
  type,
  title,
  body,
  link,
  related_entity_type,
  related_entity_id,
  priority
)
values (
  '20000000-0000-0000-0000-000000000001',
  '50000000-0000-0000-0000-000000000001',
  'ticket_shared',
  'Ticket compartilhado',
  'ATD-20260609-001 foi compartilhado no canal Atendimento.',
  '/app/chat?conversation=d1000000-0000-4000-8000-000000000001',
  'tickets',
  '70000000-0000-0000-0000-000000000001',
  'normal'
)
on conflict do nothing;

delete from public.notification_preferences a
using public.notification_preferences b
where a.ctid < b.ctid
  and a.tenant_id = b.tenant_id
  and a.profile_id = b.profile_id;

do $$
begin
  alter table public.notification_preferences
    add constraint notification_preferences_tenant_profile_unique unique (tenant_id, profile_id);
exception when duplicate_object then null;
end $$;

insert into public.notification_preferences (tenant_id, profile_id)
values (
  '20000000-0000-0000-0000-000000000001',
  '50000000-0000-0000-0000-000000000001'
)
on conflict do nothing;

insert into public.permissions (code, name, resource, action)
values
  ('integrations.view', 'Visualizar integracoes', 'integrations', 'view'),
  ('integrations.manage', 'Gerenciar integracoes', 'integrations', 'manage'),
  ('integrations.test', 'Testar integracoes', 'integrations', 'test'),
  ('integrations.view_logs', 'Visualizar logs de integracoes', 'integrations', 'view_logs'),
  ('integrations.retry', 'Reprocessar integracoes', 'integrations', 'retry'),
  ('email.manage', 'Gerenciar e-mail', 'email', 'manage'),
  ('whatsapp.manage', 'Gerenciar WhatsApp', 'whatsapp', 'manage'),
  ('chatbot.manage', 'Gerenciar chatbot', 'chatbot', 'manage'),
  ('webhooks.manage', 'Gerenciar webhooks', 'webhooks', 'manage'),
  ('api_keys.manage', 'Gerenciar API keys', 'api_keys', 'manage'),
  ('api_docs.view', 'Ver documentacao da API', 'api_docs', 'view'),
  ('automation.manage', 'Gerenciar automacoes', 'automation', 'manage'),
  ('n8n.manage', 'Gerenciar n8n', 'n8n', 'manage')
on conflict do nothing;

insert into public.role_permissions (role_id, permission_id)
select '30000000-0000-0000-0000-000000000001', id
from public.permissions
where code in (
  'integrations.view',
  'integrations.manage',
  'integrations.test',
  'integrations.view_logs',
  'integrations.retry',
  'email.manage',
  'whatsapp.manage',
  'chatbot.manage',
  'webhooks.manage',
  'api_keys.manage',
  'api_docs.view',
  'automation.manage',
  'n8n.manage'
)
on conflict do nothing;

insert into public.integrations (
  id,
  tenant_id,
  kind,
  provider,
  name,
  status,
  department_id,
  capabilities,
  created_by,
  updated_by
)
values
  (
    'e1000000-0000-4000-8000-000000000001',
    '20000000-0000-0000-0000-000000000001',
    'email',
    'smtp',
    'SMTP demo',
    'active',
    '40000000-0000-0000-0000-000000000001',
    '{"list":["send","receive","threading"]}'::jsonb,
    '50000000-0000-0000-0000-000000000001',
    '50000000-0000-0000-0000-000000000001'
  ),
  (
    'e1000000-0000-4000-8000-000000000002',
    '20000000-0000-0000-0000-000000000001',
    'whatsapp',
    'whatsapp_cloud',
    'WhatsApp demo',
    'active',
    '40000000-0000-0000-0000-000000000001',
    '{"list":["send","receive","templates","status"]}'::jsonb,
    '50000000-0000-0000-0000-000000000001',
    '50000000-0000-0000-0000-000000000001'
  ),
  (
    'e1000000-0000-4000-8000-000000000003',
    '20000000-0000-0000-0000-000000000001',
    'n8n',
    'n8n',
    'n8n demo',
    'draft',
    null,
    '{"list":["automation","webhook"]}'::jsonb,
    '50000000-0000-0000-0000-000000000001',
    '50000000-0000-0000-0000-000000000001'
  )
on conflict do nothing;

insert into public.email_accounts (
  tenant_id,
  integration_id,
  name,
  email_address,
  sender_name,
  provider,
  department_id,
  signature,
  status
)
values (
  '20000000-0000-0000-0000-000000000001',
  'e1000000-0000-4000-8000-000000000001',
  'Atendimento demo',
  'atendimento@demo.local',
  'Atendimento',
  'smtp',
  '40000000-0000-0000-0000-000000000001',
  'Equipe de atendimento',
  'active'
)
on conflict do nothing;

insert into public.whatsapp_accounts (
  tenant_id,
  integration_id,
  name,
  phone_number,
  provider,
  status,
  department_id,
  external_identifier,
  chatbot_enabled
)
values (
  '20000000-0000-0000-0000-000000000001',
  'e1000000-0000-4000-8000-000000000002',
  'WhatsApp atendimento',
  '+5511999990000',
  'whatsapp_cloud',
  'active',
  '40000000-0000-0000-0000-000000000001',
  'demo-phone-number-id',
  true
)
on conflict do nothing;

insert into public.integration_logs (
  tenant_id,
  integration_id,
  provider,
  event_type,
  direction,
  status,
  request_id,
  correlation_id,
  payload_preview
)
values (
  '20000000-0000-0000-0000-000000000001',
  'e1000000-0000-4000-8000-000000000001',
  'smtp',
  'connection.test',
  'internal',
  'success',
  'seed-request',
  'seed-correlation',
  '{"message":"demo"}'::jsonb
)
on conflict do nothing;
