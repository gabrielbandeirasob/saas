import Link from "next/link";
import { Download, FileSpreadsheet } from "lucide-react";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function getParam(params: Record<string, string | string[] | undefined>, key: string) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

export default async function ReportsPage({ searchParams }: { searchParams?: SearchParams }) {
  const params = (await searchParams) ?? {};
  const reportType = getParam(params, "type") ?? "tickets";
  const status = getParam(params, "status") ?? "";
  const format = getParam(params, "format") ?? "csv";
  let requests: Array<{ id: string; report_type: string; format: string; status: string; created_at: string }> = [];

  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("report_requests")
      .select("id, report_type, format, status, created_at")
      .order("created_at", { ascending: false })
      .limit(10);
    requests = data ?? [];
  } else {
    requests = [
      { id: "demo-report", report_type: "tickets", format: "csv", status: "completed", created_at: new Date().toISOString() }
    ];
  }

  const query = new URLSearchParams({
    type: reportType,
    status,
    format,
    columns: "protocol,subject,status,priority,channel,department,created_at"
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Relatorios</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Construtor simples com filtros, colunas e exportacao segura por tenant.
        </p>
      </div>

      <Panel>
        <form className="grid gap-4 md:grid-cols-4" action="/app/relatorios">
          <label className="block space-y-2 text-sm font-medium">
            <span>Tipo</span>
            <select name="type" className="h-10 w-full rounded-md border border-border px-3" defaultValue={reportType}>
              <option value="tickets">Tickets</option>
              <option value="sla">SLA</option>
              <option value="satisfaction">Avaliacoes</option>
              <option value="ombudsman">Ouvidoria</option>
              <option value="audit">Auditoria</option>
            </select>
          </label>
          <label className="block space-y-2 text-sm font-medium">
            <span>Status</span>
            <select name="status" className="h-10 w-full rounded-md border border-border px-3" defaultValue={status}>
              <option value="">Todos</option>
              <option value="new">Novo</option>
              <option value="open">Aberto</option>
              <option value="pending">Pendente</option>
              <option value="resolved">Resolvido</option>
              <option value="closed">Fechado</option>
            </select>
          </label>
          <label className="block space-y-2 text-sm font-medium">
            <span>Formato</span>
            <select name="format" className="h-10 w-full rounded-md border border-border px-3" defaultValue={format}>
              <option value="csv">CSV</option>
              <option value="xlsx">XLSX</option>
              <option value="pdf">PDF</option>
            </select>
          </label>
          <div className="flex items-end gap-2">
            <button className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground">
              Aplicar
            </button>
            <Link
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border px-4 text-sm"
              href={`/api/reports/export?${query.toString()}`}
            >
              <Download size={16} />
              Exportar
            </Link>
          </div>
        </form>
      </Panel>

      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-border bg-muted text-left">
            <tr>
              <th className="px-4 py-3">Tipo</th>
              <th className="px-4 py-3">Formato</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Criado em</th>
            </tr>
          </thead>
          <tbody>
            {requests.map((request) => (
              <tr key={request.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3 font-medium">
                  <FileSpreadsheet className="mr-2 inline text-primary" size={16} />
                  {request.report_type}
                </td>
                <td className="px-4 py-3">{request.format}</td>
                <td className="px-4 py-3">{request.status}</td>
                <td className="px-4 py-3">{new Date(request.created_at).toLocaleString("pt-BR")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}
