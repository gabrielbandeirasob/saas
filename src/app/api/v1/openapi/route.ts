import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    openapi: "3.1.0",
    info: {
      title: "Atende SaaS API",
      version: "1.0.0"
    },
    security: [{ bearerAuth: [] }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          description: "Use a API key criada em /app/configuracoes/integracoes/api."
        }
      }
    },
    paths: {
      "/api/v1/tickets": {
        get: {
          summary: "Lista tickets",
          security: [{ bearerAuth: ["tickets:read"] }],
          parameters: [
            { name: "limit", in: "query", schema: { type: "integer", maximum: 100 } },
            { name: "cursor", in: "query", schema: { type: "string" } }
          ]
        },
        post: {
          summary: "Cria ticket",
          security: [{ bearerAuth: ["tickets:write"] }],
          parameters: [{ name: "Idempotency-Key", in: "header", schema: { type: "string" } }]
        }
      },
      "/api/v1/departments": {
        get: {
          summary: "Lista departamentos ativos",
          security: [{ bearerAuth: ["departments:read"] }]
        }
      },
      "/api/v1/webhooks/inbound/{source}": {
        post: {
          summary: "Recebe evento de provedor externo",
          parameters: [
            { name: "source", in: "path", required: true, schema: { type: "string" } },
            { name: "x-atende-tenant-id", in: "header", required: true, schema: { type: "string" } },
            { name: "x-atende-signature", in: "header", schema: { type: "string" } },
            { name: "x-atende-timestamp", in: "header", schema: { type: "string" } }
          ]
        }
      }
    }
  });
}
