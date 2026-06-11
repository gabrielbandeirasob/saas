# API publica

Prefixo: `/api/v1`.

Endpoints iniciais:

- `GET /api/v1/tickets`
- `POST /api/v1/tickets`
- `GET /api/v1/departments`
- `GET /api/v1/openapi`

Autenticacao por API key:

```bash
curl -H "Authorization: Bearer ats_xxx" http://localhost:3000/api/v1/tickets
```

Formato de resposta:

```json
{ "data": {}, "meta": {}, "error": null }
```

Erros nao retornam stack trace. Criacoes aceitam `Idempotency-Key`.
