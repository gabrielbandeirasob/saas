# Atende SaaS

Plataforma SaaS multi-tenant para atendimento, ouvidoria, tickets, gestão de equipes e comunicação interna.

## Execução local

1. Instale as dependências com `npm install`.
2. Copie `.env.example` para `.env.local` e preencha as variáveis do Supabase.
3. Inicie o Supabase local com `supabase start`.
4. Aplique as migrations com `supabase db reset`.
5. Rode `npm run dev` e acesse `http://localhost:3000`.

Credencial local criada pelo seed:

- E-mail: `admin@demo.local`
- Senha: `DevOnly!12345`

Use apenas em desenvolvimento.

## Scripts

- `npm run dev`: ambiente local.
- `npm run lint`: análise estática.
- `npm run build`: build de produção.
- `npm test`: testes automatizados.

## Segurança

O isolamento multi-tenant é aplicado por `tenant_id`, Supabase Auth, funções auxiliares e RLS no PostgreSQL. Chaves de serviço são exclusivamente server-side e nunca devem ser usadas no navegador.
