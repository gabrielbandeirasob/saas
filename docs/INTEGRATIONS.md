# Integracoes

A Fase 7 usa uma arquitetura por provedores substituiveis. Tickets nao dependem diretamente de Resend, SendGrid, Gmail, Microsoft, Meta, Evolution API ou n8n.

## Rotas

- `/app/configuracoes/integracoes`
- `/app/configuracoes/integracoes/email`
- `/app/configuracoes/integracoes/whatsapp`
- `/app/configuracoes/integracoes/chatbot`
- `/app/configuracoes/integracoes/webhooks`
- `/app/configuracoes/integracoes/api`
- `/app/configuracoes/integracoes/n8n`
- `/app/configuracoes/integracoes/logs`

## Segredos

Credenciais sao criptografadas com `INTEGRATIONS_MASTER_KEY` e armazenadas em `integration_credentials`. A tabela nao possui policy de select direta. Logs usam payload mascarado.

## Provedores

Interfaces implementadas em `src/lib/integrations/types.ts`:

- `EmailProvider`
- `WhatsAppProvider`
- `ChatbotProvider`
- `WebhookProvider`
- `AutomationProvider`

Adaptadores iniciais ficam em `src/lib/integrations/providers.ts`.

## Variaveis

- `INTEGRATIONS_MASTER_KEY`: chave mestra server-side para segredos.
- `SUPABASE_SERVICE_ROLE_KEY`: usada apenas server-side para API publica e webhooks.
