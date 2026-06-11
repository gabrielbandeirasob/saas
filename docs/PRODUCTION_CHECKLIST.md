# Checklist De Producao

- Banco com migrations 001-010 aplicadas.
- RLS ativa em tabelas de tenant, billing, dominios e admin SaaS.
- `SUPABASE_SERVICE_ROLE_KEY` somente no servidor.
- `MERCADO_PAGO_ACCESS_TOKEN` configurado em producao.
- Webhook de Mercado Pago apontando para `/api/billing/webhook/mercado_pago`.
- `CRON_SECRET` configurado.
- Cron de billing ativo.
- Dominios verificados.
- Storage privado.
- Logs e alertas ativos.
- Backups ativos.
- Termos, privacidade e suporte publicados.
- Plano de rollback documentado.
