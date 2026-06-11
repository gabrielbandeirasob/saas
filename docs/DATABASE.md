# Banco de dados

## Convencoes

- Chaves primarias UUID.
- `tenant_id` obrigatorio em tabelas empresariais.
- `created_at` e `updated_at` em tabelas mutaveis.
- Soft delete quando houver retencao, auditoria ou anexos.
- Indices por `tenant_id`, status, departamento, responsavel, datas e busca.

## Fase 1

A migration `001_foundation.sql` cria:

- Tenants, configuracoes e dominios.
- Planos e assinaturas.
- Profiles.
- Roles, permissions, role permissions e user roles.
- Departamentos e membros.
- Convites.
- Auditoria.
- Funcoes auxiliares, triggers de `updated_at` e RLS.

## Fase 2

A migration `002_ticket_core.sql` inicia o nucleo de tickets:

- Contatos por tenant.
- Tickets com protocolo, status, prioridade, canal, departamento, responsavel e contato.
- Mensagens inbound, outbound e internas.
- Timeline auditavel por ticket.
- Metadados de anexos com storage path privado.
- RLS por tenant e permissoes `tickets.view`, `tickets.create` e `tickets.reply`.

## Proximas fases

As proximas migrations devem adicionar SLA, integracoes, relatorios,
ponto, metas, chat interno e APIs externas sem relaxar as politicas RLS ja
estabelecidas.

## Fase 3

A migration `003_external_portals.sql` adiciona suporte aos portais externos:

- Hash de token publico por ticket para acompanhamento e avaliacao.
- Pesquisa de satisfacao por ticket.
- RLS para leitura interna da satisfacao.
- Nenhuma policy anonima ampla em tabelas empresariais.

## Isolamento

O acesso normal usa o JWT do usuario. A service role deve ser limitada a tarefas
administrativas server-side, webhooks confiaveis e seeds locais. Nenhuma tela ou
funcao de navegador pode depender da service role.

## Fase 4

A migration `005_sla_metrics_reports.sql` adiciona:

- Calendarios de funcionamento, horarios, feriados e excecoes.
- Politicas, condicoes, metas, instancias, eventos e escalonamentos de SLA.
- Jobs em segundo plano, tentativas e locks para processamento idempotente.
- Snapshots de metricas, preferencias de dashboard e filtros salvos.
- Templates, requisicoes, arquivos e downloads de relatorios.
- RLS em todas as novas tabelas com permissoes de SLA, dashboard, metricas e relatorios.

## Fase 5

A migration `006_team_time_performance.sql` adiciona:

- Cargos, perfis de colaborador, gestores e hierarquia com bloqueio de ciclos.
- Jornadas, dias de jornada, atribuicoes, ponto, ajustes, fechamentos e resumos diarios.
- Ausencias, status operacional e separacao entre presenca e controle de ponto.
- Metas, progresso, ciclos de avaliacao, competencias, respostas e planos de desenvolvimento.
- Ranking opcional com snapshots e configuracao por tenant.
- RLS em todas as novas tabelas com permissoes de equipe, ponto, metas, performance e ranking.

## Fase 6

A migration `007_internal_chat_notifications.sql` adiciona:

- Conversas internas individuais, grupos, canais, canais de departamento, conversas de ticket e projetos.
- Membros, papeis, leitura por marcador, threads, mensagens, edicoes, mencoes, reacoes e fixacoes.
- Anexos privados no bucket `internal-chat` com validacao de caminho, MIME type, extensao e tamanho.
- Compartilhamento e encaminhamento de tickets sem duplicar o ticket.
- Presenca basica, eventos temporarios de digitacao, moderacao, notificacoes e preferencias.
- Full-text search de mensagens, idempotencia de envio e chave unica para conversa direta por par de usuarios.
- RLS em todas as tabelas com acesso por participacao ativa na conversa, sem policy administrativa ampla.

A migration `008_internal_chat_storage_policies.sql` complementa a Fase 6 com policies no Supabase Storage para o bucket privado `internal-chat`, restringindo leitura e upload a membros da conversa.

## Fase 7

A migration `009_integrations_automation_api.sql` adiciona:

- Integracoes desacopladas por tipo e provedor.
- Credenciais criptografadas e sem policy de leitura direta.
- Contas de e-mail, mensagens, headers, sync state e eventos de entrega.
- Contas WhatsApp, mensagens, status e templates.
- Fluxos, blocos, sessoes e eventos de chatbot.
- Webhooks de entrada e saida com idempotencia, assinatura e retry.
- API keys hashadas, escopos, requests e idempotency keys.
- Logs de integracao, jobs, dead-letter, conexoes n8n e eventos de automacao.
- RLS em todas as tabelas por tenant e permissao administrativa especifica.

## Fase 8

A migration `010_saas_admin_billing_domains.sql` adiciona:

- Expansao de `subscription_plans`, `tenant_subscriptions`, `tenant_domains` e `tenants`.
- Features por plano e overrides por tenant.
- Clientes, faturas, itens, pagamentos, tentativas, estornos, creditos, cupons e webhooks financeiros.
- Limites, overrides, contadores e snapshots de uso.
- Permissoes, roles e usuarios do admin SaaS.
- Impersonacao auditada, auditoria SaaS, configuracoes globais, saude e manutencao.
- Funcoes para permissao SaaS, preco de plano, reconciliacao de uso e checagem de limite.
