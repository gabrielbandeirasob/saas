import { Panel } from "@/components/ui/panel";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function UsagePage() {
  const session = await requireAppSession();
  await requirePermission("usage.view");
  const supabase = await createClient();
  const [{ data: counters }, { data: limits }] = await Promise.all([
    supabase.from("tenant_usage_counters").select("metric, used_value, updated_at").eq("tenant_id", session.tenantId),
    supabase.from("tenant_limits").select("metric, allowed_value, source").eq("tenant_id", session.tenantId)
  ]);

  return (
    <div>
      <div className="mb-6"><p className="text-sm font-medium text-primary">Assinatura</p><h1 className="text-2xl font-semibold">Uso</h1></div>
      <section className="grid gap-4 md:grid-cols-2">
        {(counters ?? []).map((counter) => {
          const limit = limits?.find((item) => item.metric === counter.metric);
          const allowed = Number(limit?.allowed_value ?? 0);
          const used = Number(counter.used_value ?? 0);
          const percent = allowed > 0 ? Math.min(100, Math.round((used / allowed) * 100)) : 0;
          return (
            <Panel key={counter.metric} className="p-4">
              <div className="flex justify-between gap-3 text-sm">
                <span className="font-medium">{counter.metric}</span>
                <span className="text-muted-foreground">{used}/{allowed || "sem limite"}</span>
              </div>
              <div className="mt-3 h-2 rounded bg-muted"><div className="h-2 rounded bg-primary" style={{ width: `${percent}%` }} /></div>
              <p className="mt-2 text-xs text-muted-foreground">Origem: {limit?.source ?? "contador"} · Atualizado {new Date(counter.updated_at).toLocaleString("pt-BR")}</p>
            </Panel>
          );
        })}
      </section>
    </div>
  );
}
