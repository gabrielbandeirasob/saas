# Billing

A Fase 8 adiciona billing multi-tenant com calculo de preco no servidor, faturas, pagamentos, cupons, webhooks e idempotencia.

## Gateway

O gateway funcional inicial e Mercado Pago via `BillingProvider`. Stripe e Asaas ficam como adaptadores futuros sem acoplar o nucleo da assinatura.

Variaveis:

- `BILLING_DEFAULT_GATEWAY=mercado_pago`
- `MERCADO_PAGO_ACCESS_TOKEN`
- `MERCADO_PAGO_WEBHOOK_SECRET`
- `NEXT_PUBLIC_APP_URL`

Sem `MERCADO_PAGO_ACCESS_TOKEN`, o checkout usa modo mock local e retorna para `/app/assinatura/pendente`.

## Webhook

Endpoint: `POST /api/billing/webhook/[gateway]`.

O endpoint registra `billing_webhook_events`, aplica `payload_hash`, usa evento externo como idempotencia e resolve o tenant por referencia oficial ja gravada no banco, nao por `tenant_id` enviado pelo cliente.

## Regras

- Preco vem de `subscription_plans`.
- Cupom vem de `billing_coupons`.
- Faturas usam `billing_invoices` e `billing_invoice_items`.
- Pagamentos usam `billing_payments` e `billing_payment_attempts`.
- Operacoes financeiras possuem `idempotency_key`.
