import { NextResponse } from "next/server";

export function GET() {
  return NextResponse.json({
    ok: true,
    version: "v1",
    modules: ["foundation", "auth", "rbac", "tenancy", "tickets", "chat", "integrations", "public-api", "billing", "saas-admin", "domains", "usage-limits"]
  });
}
