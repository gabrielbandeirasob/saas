# Functional Audit

Status: auditoria iniciada pela Prioridade 1 em 2026-06-10.

Escopo desta rodada: login, sessao, tenant atual, Supabase, RLS/RPC de permissoes, navegacao principal e erros JavaScript. A auditoria completa das prioridades 2 a 5 ainda nao deve ser considerada concluida.

## Diagnostico inicial

- O app inicia em `http://localhost:3000`.
- `/` redireciona para `/login`.
- `/login` carrega sem erro JavaScript apos limpeza do cache `.next`.
- Login com `admin@demo.local` / `DevOnly!12345` autentica no Supabase real.
- O usuario autenticado possui profile e tenant ativo:
  - usuario: `admin@demo.local`
  - tenant: `empresa-demo`
  - tenant status: `active`
- Rotas protegidas sem cookie redirecionam para `/login?redirectTo=...`.
- Rotas autenticadas principais carregaram em sessao real: `/app`, `/app/dashboard`, `/app/tickets`, `/app/departamentos`, `/app/configuracoes/usuarios`.
- `SUPABASE_SERVICE_ROLE_KEY` no ambiente local ainda estava com placeholder. O codigo agora rejeita esse placeholder cedo no admin client.

## Bloqueadores Prioridade 1

| Area | Estado | Evidencia | Causa | Acao |
| --- | --- | --- | --- | --- |
| Login | Funcional | Supabase Auth aceitou `admin@demo.local` e redirecionou para `/app` | N/A | Mantido |
| Sessao | Funcional | Middleware redireciona anonimos e permite sessao real | N/A | Mantido |
| Tenant atual | Funcional | `profiles -> tenants` retorna tenant ativo `empresa-demo` | N/A | Mantido |
| RPC `has_permission` | Bloqueada por RLS/grant | chamada autenticada retornou `42501 permission denied for schema app` | wrapper publico era `security invoker` e nao havia grant explicito suficiente | Migration `011_priority1_rpc_grants.sql` criada |
| RPC `has_saas_permission` | Com erro | chamada autenticada retornou `PGRST202 function public.has_saas_permission not found` | banco remoto nao expoe wrapper publico esperado ou migration nao aplicada/schema cache desatualizado | Migration `011_priority1_rpc_grants.sql` recria wrapper e grant |
| Admin client | Com erro de configuracao | service role local era placeholder | env aceita valor textual invalido ate falhar como `Invalid API key` | `createAdminClient` agora rejeita placeholder |
| Navegacao principal | Parcialmente funcional | links navegam, mas nao havia estado ativo | ausencia de `usePathname`/`aria-current` | `NavLink` client criado com estado ativo |
| Botao notificacoes | Apenas visual | botao no header nao tinha handler, rota ou feedback | interface sem implementacao | botao removido do shell |
| Console JS | Funcional apos reset | overlay `__webpack_modules__...` sumiu apos reiniciar e limpar `.next` | cache dev corrompido por `next build` durante `next dev` | resolvido operacionalmente |

## Estados por rota - Prioridade 1

| Rota | Estado | Observacao |
| --- | --- | --- |
| `/` | Funcional | redireciona para `/login` |
| `/login` | Funcional | valida via Zod, usa Supabase Auth e mostra loading/erro |
| `/app` | Funcional | redireciona para `/app/dashboard` quando autenticado |
| `/app/dashboard` | Parcialmente funcional | carrega dados reais quando disponiveis, mas depende de RPC de permissao para fluxos relacionados |
| `/app/departamentos` | Parcialmente funcional | lista dados; mutations dependem de `has_permission` corrigido no banco |
| `/app/configuracoes/usuarios` | Parcialmente funcional | tela abre; convite depende de service role real e permissao |
| `/app/assinatura` | Bloqueada por RLS/grant | redireciona por falha em `requirePermission("billing.view")` enquanto RPC falha |
| `/admin-saas` | Bloqueada por RLS/grant | redireciona por `has_saas_permission` ausente/falha no banco remoto |

## Inventario de interfaces incompletas encontrado

Este inventario foi produzido por leitura estatica e precisa de testes manuais na etapa correspondente.

### Apenas visual ou estaticas

- `src/app/app/configuracoes/page.tsx`
- `src/app/app/configuracoes/ouvidoria/page.tsx`
- `src/app/app/configuracoes/personalizacao/page.tsx`
- `src/app/app/configuracoes/portal-cliente/page.tsx`
- `src/app/app/configuracoes/satisfacao/page.tsx`
- `src/app/app/dashboard/equipe/page.tsx`
- `src/app/app/desenvolvimento/page.tsx`
- `src/app/app/ponto/fechamentos/page.tsx`
- `src/app/app/ranking/page.tsx`
- `src/app/app/sla/page.tsx`
- varias rotas `src/app/admin-saas/*` ainda sao tabelas genericas ou paginas estaticas.

### Usa fallback demo/mock em runtime

- `src/lib/demo/*`
- varias paginas de tickets, dashboard, equipe, ponto, metas, avaliacoes, relatorios, integracoes e portal ainda possuem fallback demo para ambiente local sem Supabase real.
- Com Supabase real, esses fallbacks nao devem substituir persistencia real; precisam ser auditados nas prioridades 2 a 5.

## Correcoes realizadas nesta rodada

- Criada migration `supabase/migrations/011_priority1_rpc_grants.sql`.
- Criado teste `supabase/migrations/priority1-rpc-grants-security.test.ts`.
- `createAdminClient` passa a rejeitar `SUPABASE_SERVICE_ROLE_KEY=server-only-for-admin-tasks`.
- Removido botao de notificacoes sem implementacao do shell.
- Criado `src/components/app-shell/nav-link.tsx` para estado ativo e `aria-current` na navegacao.

## Pendencias reais antes de avancar para Prioridade 2

1. Aplicar a migration `011_priority1_rpc_grants.sql` no Supabase conectado.
2. Recarregar schema cache do PostgREST ou aguardar propagacao.
3. Substituir `SUPABASE_SERVICE_ROLE_KEY` por service role real em `.env.local`.
4. Reiniciar `next dev`.
5. Revalidar:
   - `rpc public.has_permission`
   - `rpc public.has_saas_permission`
   - `/app/assinatura`
   - `/admin-saas`
   - convite de usuario
   - API publica autenticada

## Validacoes executadas

- HTTP anonimo:
  - `/` -> `307 /login`
  - `/login` -> `200`
  - `/app/*` -> `307 /login?redirectTo=...`
  - `/api/v1/health` -> `200`
- Supabase autenticado:
  - login ok
  - profile ok
  - tenant ok
  - select `departments`, `profiles`, `tickets`, `subscription_plans` ok
  - RPC de permissao bloqueada ate aplicar migration

## Criterio para fechar Prioridade 1

Prioridade 1 so deve ser marcada como concluida quando, no banco conectado:

- `has_permission` retornar booleano para usuario autenticado sem erro 42501.
- `has_saas_permission` existir e retornar booleano sem erro PGRST202.
- rotas protegidas autorizadas abrirem sem redirecionamento indevido.
- rotas sem permissao mostrarem bloqueio claro ou redirecionamento intencional.
- service role real estiver configurada para fluxos server-side.
- lint, typecheck, testes e build passarem.
