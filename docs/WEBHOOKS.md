# Webhooks

Webhooks de entrada usam `/api/v1/webhooks/inbound/{source}`.

Headers esperados:

- `x-atende-tenant-id`
- `x-atende-signature`
- `x-atende-timestamp`
- `x-request-id`

Eventos recebidos sao registrados em `incoming_webhook_events` com payload bruto, payload normalizado, assinatura, request ID, correlation ID e idempotencia.

Webhooks de saida ficam em `outgoing_webhooks` e entregas em `outgoing_webhook_deliveries`. URLs sao validadas contra SSRF e exigem HTTPS.
