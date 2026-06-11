# Permissoes

## Modelo RBAC

Permissoes sao registros granulares em `permissions`. Perfis (`roles`) recebem permissoes por `role_permissions`, e usuarios recebem perfis por `user_roles`. O campo `department_id` em `user_roles` permite escopo departamental.

## Perfis iniciais

- Superadministrador da plataforma
- Proprietario da empresa
- Administrador da empresa
- Gestor
- Supervisor
- Atendente
- Analista
- Financeiro
- Ouvidoria
- Marketing
- Administrativo
- Colaborador
- Cliente externo

## Permissoes iniciais

As permissoes usam formato `recurso.acao`, como `tickets.view`, `tickets.create`, `reports.export`, `users.manage`, `departments.manage`, `sla.manage`, `audit.view` e `tenant.manage`.

## Fase 4

Permissoes adicionadas:

- `sla.view`
- `sla.manage`
- `sla.override`
- `sla.view_all`
- `dashboard.operational`
- `dashboard.executive`
- `reports.create`
- `reports.view_all_departments`
- `reports.audit`
- `metrics.view_team`
- `metrics.view_individual`

## Regras

- A UI pode ocultar acoes, mas o banco e o servidor precisam bloquear acessos.
- Perfis customizados sao permitidos por tenant.
- Permissoes sensiveis de ouvidoria, SLA override, exportacao e relatorios sigilosos devem gerar auditoria.
- Superadmin da plataforma nao e o mesmo que administrador de tenant.

## Fase 5

Permissoes adicionadas:

- `team.view`
- `team.manage`
- `team.view_sensitive`
- `team.view_subordinates`
- `time_clock.use`
- `time_clock.view_own`
- `time_clock.view_team`
- `time_clock.manage`
- `time_clock.adjust`
- `time_clock.approve`
- `time_clock.close_period`
- `goals.view_own`
- `goals.view_team`
- `goals.manage`
- `performance.view_own`
- `performance.view_team`
- `performance.manage`
- `performance.evaluate`
- `performance.release`
- `ranking.view`
- `ranking.manage`

## Fase 6

Permissoes adicionadas:

- `chat.access`
- `chat.create_direct`
- `chat.create_group`
- `chat.create_channel`
- `chat.manage_group`
- `chat.manage_channel`
- `chat.invite`
- `chat.remove_member`
- `chat.send`
- `chat.edit_own`
- `chat.delete_own`
- `chat.delete_any`
- `chat.pin`
- `chat.mention_all`
- `chat.share_ticket`
- `chat.forward_ticket`
- `chat.view_presence`
- `chat.moderate`
- `chat.view_reports`
- `chat.audit`
- `notifications.manage`

Conversas privadas dependem de associacao em `internal_conversation_members`. Permissoes administrativas permitem gerir canal, moderacao e auditoria, mas nao liberam leitura irrestrita de mensagens privadas sem politica especifica e processo auditavel.

## Fase 7

Permissoes adicionadas:

- `integrations.view`
- `integrations.manage`
- `integrations.test`
- `integrations.view_logs`
- `integrations.retry`
- `email.manage`
- `whatsapp.manage`
- `chatbot.manage`
- `webhooks.manage`
- `api_keys.manage`
- `api_docs.view`
- `automation.manage`
- `n8n.manage`

Credenciais de integracao nao possuem policy direta de leitura. A UI mostra apenas `secret_hint` ou dados mascarados, e operacoes com segredo devem ocorrer server-side.
