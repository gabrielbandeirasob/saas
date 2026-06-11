# E-mail

A Fase 7 modela contas de e-mail por tenant em `email_accounts` e mensagens em `email_messages`.

Provedores iniciais:

- Resend
- SendGrid
- Amazon SES
- SMTP
- IMAP
- Gmail OAuth
- Microsoft OAuth

O recebimento deve passar por idempotencia, detecao de auto-resposta, threading por `Message-ID`, `In-Reply-To`, `References`, token/protocolo no assunto e headers internos. O envio registra status, tentativa, erro e identificador externo.
