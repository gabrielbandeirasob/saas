# Segurança

## Princípios

- RLS habilitado em tabelas empresariais.
- Menor privilégio.
- Validação com Zod no servidor.
- Segredos apenas em variáveis de ambiente server-side.
- Auditoria para ações administrativas.
- Proteção contra IDOR por `tenant_id` e políticas no banco.

## LGPD

A modelagem prevê consentimento, retenção, soft delete, anonimização futura e exportação de dados do titular. Dados sensíveis de ouvidoria terão políticas específicas na Fase 3.

## Checklist

- Não usar service role no browser.
- Não registrar senhas, tokens, cookies ou anexos sensíveis em logs.
- URLs de anexos privadas e temporárias.
- Convites com expiração.
- Rate limiting nas APIs públicas nas fases seguintes.
- Testes de isolamento multi-tenant.

## Fase 7

- Credenciais de integracao ficam em `integration_credentials` criptografadas com `INTEGRATIONS_MASTER_KEY`.
- API keys sao armazenadas somente como hash SHA-256 e a chave completa aparece uma vez.
- Webhooks de saida exigem HTTPS e passam por validacao SSRF contra localhost, IP privado e dominios internos.
- Webhooks de entrada registram request ID, correlation ID, payload hash e idempotencia.
- Logs devem usar payload mascarado e nunca conter tokens, senhas ou chaves completas.
- A service role pode ser usada apenas em rotas server-side da API publica e webhooks para resolver API keys e tenant.

## Fase 8

- Precos, cupons e limites sao calculados no servidor.
- Webhooks financeiros usam idempotencia por evento externo e nao aceitam `tenant_id` arbitrario do payload.
- Tabelas financeiras possuem RLS e policies separadas para tenant e superadministrador.
- `service_role` continua restrita a rotas server-side, cron e webhooks.
- Impersonacao exige motivo, permissao `saas.tenants.impersonate`, expiracao e auditoria.
- Dominios sao unicos globalmente e exigem token de verificacao para reduzir risco de takeover.
