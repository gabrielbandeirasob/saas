# Chat interno e notificacoes

A Fase 6 adiciona comunicacao interna multi-tenant com conversas individuais, grupos, canais, compartilhamento de tickets, notificacoes, presenca basica e anexos privados.

## Banco e RLS

A migration `007_internal_chat_notifications.sql` cria as entidades `internal_conversations`, `internal_conversation_members`, `internal_messages`, `internal_message_reads`, `internal_message_attachments`, `internal_ticket_shares`, `internal_notifications`, `notification_preferences` e tabelas auxiliares de threads, mencoes, reacoes, fixacoes, moderacao e presenca.

O acesso a mensagens nao e baseado apenas em `tenant_id`. As politicas usam `app.can_view_internal_conversation` e `app.can_send_internal_message`, que exigem participacao ativa ou regra explicita de canal publico/departamento. Gestores nao recebem acesso automatico a conversas privadas de subordinados.

## Tempo real

O cliente assina canais Supabase Realtime por `tenant` e `conversation_id`. A persistencia sempre acontece primeiro no banco; eventos realtime apenas notificam a interface para atualizar ou reconectar. O componente cancela a subscription no unmount para evitar listeners duplicados.

## Leitura e paginacao

Leitura usa marcador por usuario/conversa em `internal_message_reads`, com `last_read_message_id`, `last_read_at` e contador agregado. A UI carrega mensagens com limite inicial de 40 itens em ordem reversa, preparada para cursor por `created_at` e `id`.

## Retencao e exclusao

Conversas possuem `retention_policy` em JSON. Mensagens, anexos, conversas e notificacoes usam exclusao logica. Conversas oficiais podem exigir retencao obrigatoria pelo proprio campo de politica.

## Tickets e ouvidoria

Compartilhamento de ticket grava vinculo em `internal_ticket_shares` e nao copia dados completos para a mensagem. Encaminhamento pelo chat atualiza o ticket real, registra timeline e auditoria. Conteudo de ouvidoria pode ser marcado com `sensitive_level = 'ombudsman_confidential'` e a RLS exige `ombudsman.view_confidential`.

## Anexos

O bucket `internal-chat` e privado. O caminho segue `tenant/conversation/attachment/file`, com validacao contra path traversal, extensoes executaveis e MIME types nao permitidos. URLs publicas permanentes nao devem ser usadas; o acesso deve ser por URL assinada para membros da conversa.

A migration `008_internal_chat_storage_policies.sql` adiciona policies em `storage.objects` para leitura, upload, update e delete. Todas conferem o tenant pelo primeiro segmento do path e a conversa pelo segundo segmento, usando `app.can_view_internal_conversation` ou `app.can_send_internal_message`.

## Preferencias

`notification_preferences` guarda preferencias por usuario e tenant para mensagens diretas, mencoes, threads, reacoes, canais, tickets, avisos, som, desktop, nao perturbe e resumo. A tela `/app/chat` permite atualizar essas preferencias sem bloquear notificacoes criticas obrigatorias definidas no servidor.

## Testes manuais

1. Abrir `/app/chat`.
2. Criar conversa individual e repetir para confirmar reuso.
3. Criar grupo privado.
4. Criar canal de departamento com entrada automatica.
5. Enviar mensagem com Enter e quebra com Shift + Enter.
6. Responder a mensagem usando o campo de resposta quando exposto.
7. Reagir e fixar mensagem.
8. Compartilhar ticket e abrir o link interno.
9. Encaminhar ticket para responsavel ou departamento e conferir timeline.
10. Testar busca de conversas.
11. Validar rota em celular.
12. Desconectar e reconectar para observar status realtime.
13. Tentar acessar conversa privada sem ser membro por chamada direta ao banco.
14. Tentar anexos com `../`, `.exe` e MIME divergente.
15. Testar ticket de ouvidoria com e sem permissao confidencial.
