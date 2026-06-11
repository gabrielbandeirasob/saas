# Metricas

Todas as metricas da Fase 4 devem ser calculadas dentro do escopo do tenant, respeitando RLS, departamento, permissoes e filtros aplicados.

## Periodos

- Datas sao persistidas em UTC.
- Dashboards e relatorios convertem ou agrupam usando o fuso do tenant.
- Filtros incluem o inicio e excluem o fim do intervalo.
- Comparacao padrao usa o periodo imediatamente anterior com a mesma duracao.

## Tempo medio de primeira resposta

Media, em minutos uteis, entre `tickets.created_at` e a primeira mensagem publica enviada por um atendente.

Formula: `sum(first_response_business_minutes) / count(tickets_com_primeira_resposta)`

Mensagens internas nao contam como primeira resposta publica.

## Tempo medio de resolucao

Media, em minutos uteis, entre `tickets.created_at` e a primeira resolucao valida (`resolved_at` ou `closed_at`), descontando pausas.

Formula: `sum(resolution_business_minutes - paused_business_minutes) / count(tickets_resolvidos)`

## Taxa de resolucao

Percentual de tickets resolvidos ou fechados entre os tickets elegiveis no periodo.

Formula: `(tickets_resolvidos + tickets_fechados) / tickets_elegiveis * 100`

## Cumprimento de SLA

Percentual de instancias de SLA cumpridas entre instancias com SLA aplicavel.

Formula: `fulfilled / (fulfilled + breached) * 100`

## Violacao de SLA

Formula: `breached / (fulfilled + breached) * 100`

## Proximo do vencimento

Uma instancia fica em risco quando o percentual consumido atinge o limite configurado na politica, por padrao 80%.

Formula: `consumed_business_minutes / duration_minutes * 100 >= near_breach_percent`

## Backlog

Tickets que ainda nao estao em status `resolved` ou `closed`.

## Taxa de reabertura

Formula: `tickets_reabertos / tickets_resolvidos_ou_fechados * 100`

## CSAT

Percentual de avaliacoes positivas. Por padrao, notas 4 e 5 sao positivas.

Formula: `avaliacoes_com_rating_4_ou_5 / total_de_avaliacoes * 100`

## Avaliacao media

Media aritmetica das notas registradas em `satisfaction_responses.rating`.

## Privacidade

Relatorios nao devem expor tokens, codigos secretos, documentos pessoais, identidade de manifestacoes anonimas, notas internas ou conteudo completo de mensagens quando a finalidade nao exigir.
