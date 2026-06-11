# Admin SaaS

O painel fica separado em `/admin-saas` e usa permissoes `saas.*` alem de RLS.

Rotas principais:

- `/admin-saas`
- `/admin-saas/tenants`
- `/admin-saas/planos`
- `/admin-saas/assinaturas`
- `/admin-saas/faturas`
- `/admin-saas/pagamentos`
- `/admin-saas/cupons`
- `/admin-saas/dominios`
- `/admin-saas/uso`
- `/admin-saas/integracoes`
- `/admin-saas/logs`
- `/admin-saas/saude`
- `/admin-saas/configuracoes`
- `/admin-saas/auditoria`

Impersonacao exige motivo, permissao `saas.tenants.impersonate` e gera registro em `impersonation_sessions` e `saas_audit_logs`.
