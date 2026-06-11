import { Panel } from "@/components/ui/panel";
import { requireSaasPermission } from "@/server/actions/saas-admin";
import { createClient } from "@/lib/supabase/server";

export default async function Page() {
  await requireSaasPermission("saas.health.view");
  const supabase = await createClient();
  const [{ count: failedJobs }, { count: failedWebhooks }, { count: disconnected }, { data: snapshots }] = await Promise.all([
    supabase.from("dead_letter_jobs").select("id", { count: "exact", head: true }),
    supabase.from("outgoing_webhook_deliveries").select("id", { count: "exact", head: true }).eq("status", "failed"),
    supabase.from("integrations").select("id", { count: "exact", head: true }).neq("status", "active"),
    supabase.from("platform_health_snapshots").select("status, metrics, snapshot_at").order("snapshot_at", { ascending: false }).limit(10)
  ]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <div className="mb-6"><p className="text-sm font-medium text-primary">Admin SaaS</p><h1 className="text-2xl font-semibold">Saude da plataforma</h1><p className="mt-1 text-sm text-muted-foreground">Indicadores de jobs, webhooks, integracoes e snapshots operacionais.</p></div>
      <section className="grid gap-4 md:grid-cols-3">
        <Metric label="Dead-letter" value={failedJobs ?? 0} />
        <Metric label="Webhooks falhos" value={failedWebhooks ?? 0} />
        <Metric label="Integracoes nao ativas" value={disconnected ?? 0} />
      </section>
      <Panel className="mt-4 p-4">
        <h2 className="font-semibold">Snapshots</h2>
        <div className="mt-3 divide-y divide-border text-sm">
          {(snapshots ?? []).map((snapshot) => (
            <div key={snapshot.snapshot_at} className="flex justify-between gap-4 py-2">
              <span>{new Date(snapshot.snapshot_at).toLocaleString("pt-BR")}</span>
              <span className="font-medium">{snapshot.status}</span>
            </div>
          ))}
          {!snapshots?.length ? <p className="py-2 text-muted-foreground">Sem snapshots.</p> : null}
        </div>
      </Panel>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return <Panel className="p-4"><p className="text-sm text-muted-foreground">{label}</p><p className="mt-2 text-2xl font-semibold">{value}</p></Panel>;
}
