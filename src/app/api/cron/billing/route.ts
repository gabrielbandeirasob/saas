import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return apiError("cron_unauthorized", "Nao autorizado.", 401);
  }

  const supabase = createAdminClient();
  await supabase.rpc("reconcile_all_tenant_usage");
  await supabase.from("platform_health_snapshots").insert({
    status: "ok",
    metrics: { source: "billing-cron", reconciledAt: new Date().toISOString() }
  });

  return apiSuccess({ reconciled: true });
}
