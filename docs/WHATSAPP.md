# WhatsApp

A Fase 7 cria suporte inicial para WhatsApp Cloud API e Evolution API.

Contas ficam em `whatsapp_accounts`; mensagens em `whatsapp_messages`; status em `whatsapp_message_statuses`; templates em `whatsapp_templates`.

O envio deve respeitar janela de atendimento. Fora da janela, a interface deve usar template. O adaptador oficial e o Evolution API ficam isolados por `WhatsAppProvider`.
