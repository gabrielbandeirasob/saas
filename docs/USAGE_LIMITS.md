# Limites De Uso

Limites usam:

- `tenant_limits`: limite efetivo por metrica.
- `tenant_limit_overrides`: excecoes manuais.
- `tenant_usage_counters`: contador transacional/reconciliado.
- `tenant_usage_snapshots`: historico de reconciliacao.

O job `POST /api/cron/billing` chama `reconcile_all_tenant_usage`, aplica limites do plano e gera snapshot de saude.

Ao atingir limite, a regra e bloquear novas criacoes relacionadas e nunca apagar dados automaticamente.
