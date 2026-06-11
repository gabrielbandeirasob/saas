# Deploy

## Variaveis

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `NEXT_PUBLIC_APP_URL`
- `INTEGRATIONS_MASTER_KEY`
- `BILLING_DEFAULT_GATEWAY`
- `MERCADO_PAGO_ACCESS_TOKEN`
- `MERCADO_PAGO_WEBHOOK_SECRET`
- `CRON_SECRET`

## Vercel

Configure apenas variaveis `NEXT_PUBLIC_*` quando forem seguras para o navegador. `SUPABASE_SERVICE_ROLE_KEY`, `MERCADO_PAGO_ACCESS_TOKEN`, `MERCADO_PAGO_WEBHOOK_SECRET`, `INTEGRATIONS_MASTER_KEY` e `CRON_SECRET` devem ficar server-side.

## Supabase

Execute migrations em ordem, incluindo `010_saas_admin_billing_domains.sql`, e depois rode `supabase/seed.sql` em ambiente de desenvolvimento. Em producao, nao rode dados demo sem revisar.

## Cron

Agende `POST /api/cron/billing` com header `Authorization: Bearer <CRON_SECRET>` para reconciliar uso, limites e snapshot de saude.
