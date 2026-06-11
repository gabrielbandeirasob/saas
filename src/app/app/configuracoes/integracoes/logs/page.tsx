import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

export default async function IntegrationLogsPage() {
  let logs: Array<{ id: string; provider: string | null; event_type: string; direction: string; status: string; http_status: number | null; error_summary: string | null; request_id: string; correlation_id: string; created_at: string }> = [];
  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase.from("integration_logs").select("id, provider, event_type, direction, status, http_status, error_summary, request_id, correlation_id, created_at").order("created_at", { ascending: false }).limit(100);
    logs = data ?? [];
  }
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Logs de integracoes</h1>
        <p className="mt-1 text-sm text-muted-foreground">Rastreio por request ID e correlation ID, com payloads mascarados.</p>
      </div>
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="border-b border-border bg-muted text-left"><tr><th className="px-4 py-3">Data</th><th className="px-4 py-3">Provedor</th><th className="px-4 py-3">Evento</th><th className="px-4 py-3">Direcao</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">HTTP</th><th className="px-4 py-3">Correlacao</th><th className="px-4 py-3">Erro</th></tr></thead>
          <tbody>
            {logs.map((log) => <tr className="border-b border-border last:border-0" key={log.id}><td className="px-4 py-3">{new Date(log.created_at).toLocaleString("pt-BR")}</td><td className="px-4 py-3">{log.provider ?? "-"}</td><td className="px-4 py-3">{log.event_type}</td><td className="px-4 py-3">{log.direction}</td><td className="px-4 py-3">{log.status}</td><td className="px-4 py-3">{log.http_status ?? "-"}</td><td className="px-4 py-3">{log.correlation_id}</td><td className="px-4 py-3 text-muted-foreground">{log.error_summary ?? "-"}</td></tr>)}
            {logs.length === 0 ? <tr><td className="px-4 py-6 text-center text-muted-foreground" colSpan={8}>Nenhum log registrado.</td></tr> : null}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
