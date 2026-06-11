# Fila e retry

A Fase 7 usa `integration_jobs` para processamento assincrono de e-mails, WhatsApp, webhooks, chatbot, n8n e sincronizacoes.

Campos principais:

- `status`
- `priority`
- `payload`
- `idempotency_key`
- `attempts`
- `max_attempts`
- `run_after`
- `locked_at`
- `locked_by`

Falhas definitivas devem ir para `dead_letter_jobs`. O backoff inicial e calculado por `nextRetryAt` em `src/lib/integrations/engine.ts`.
