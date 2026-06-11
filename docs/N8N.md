# n8n

Conexoes n8n ficam em `n8n_connections`.

Eventos de automacao ficam em `automation_events` e podem representar:

- `ticket.created`
- `ticket.resolved`
- `sla.breached`
- `satisfaction.received`
- `message.received`
- `chatbot.transferred`

Credenciais de n8n devem ser armazenadas como segredo de integracao e nunca expostas no navegador.
