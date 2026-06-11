# Arquitetura

## Visão geral

O sistema é um SaaS B2B multi-tenant construído com Next.js App Router, TypeScript strict, Supabase Auth, PostgreSQL, Supabase Storage, Realtime e Row Level Security. A Fase 1 entrega a fundação: autenticação, tenants, RBAC, departamentos, layout protegido e auditoria.

## Árvore planejada

```text
src/
  app/
    (auth)/
    app/
    admin-saas/
    portal/
    ouvidoria/
    api/v1/
  components/
    app-shell/
    auth/
    departments/
    ui/
  lib/
    auth/
    supabase/
    tenant/
    validation/
supabase/
  migrations/
  seed.sql
docs/
```

## Camadas

- UI: componentes React, formulários com React Hook Form e validação Zod.
- Aplicação: server actions e route handlers.
- Domínio: regras de tenant, permissões, departamentos, convites e auditoria.
- Infraestrutura: clientes Supabase, migrations SQL, storage privado e jobs futuros.

## Fluxo de autenticação

Supabase Auth gerencia sessão, confirmação de e-mail e recuperação de senha. A tabela `profiles` vincula `auth.users` a `tenant_id`, status e metadados. Rotas internas passam por middleware e páginas server-side validam tenant ativo.

## Multi-tenancy

Todas as tabelas empresariais possuem `tenant_id`. A função SQL `app.current_tenant_id()` deriva o tenant do usuário autenticado e as políticas RLS comparam esse valor com a linha acessada.

## Entidades e relacionamentos

- `tenants` 1:N `profiles`, `departments`, `roles`, `invitations`, `audit_logs`.
- `roles` N:N `permissions` por `role_permissions`.
- `profiles` N:N `roles` por `user_roles`.
- `departments` N:N `profiles` por `department_members`.
- `audit_logs` referencia tenant, ator e entidade alterada.

## Riscos técnicos

- Configuração incorreta de RLS pode causar vazamento entre tenants.
- Uso indevido da service role em código client-side.
- Convites e recuperação de senha exigem configuração correta de redirect URLs.
- Multi-domínio white-label precisará validação e roteamento cuidadosos na Vercel.
- Impersonação futura exige trilha de auditoria forte e escopo mínimo.
