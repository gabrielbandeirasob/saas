import { Panel } from "@/components/ui/panel";
import { DomainForm } from "@/components/billing/billing-forms";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function DomainSettingsPage() {
  const session = await requireAppSession();
  await requirePermission("domains.manage");
  const supabase = await createClient();
  const { data } = await supabase
    .from("tenant_domains")
    .select("domain, domain_type, status, expected_record, certificate_status, is_primary, last_error")
    .eq("tenant_id", session.tenantId)
    .is("deleted_at", null)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-4">
      <div><p className="text-sm font-medium text-primary">Configuracoes</p><h1 className="text-2xl font-semibold">Dominio personalizado</h1></div>
      <Panel className="p-4"><DomainForm /></Panel>
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-border bg-muted/70 text-left"><tr><th className="px-4 py-3">Dominio</th><th className="px-4 py-3">Uso</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">DNS esperado</th><th className="px-4 py-3">Erro</th></tr></thead>
          <tbody>{(data ?? []).map((domain) => <tr key={domain.domain} className="border-b border-border last:border-0"><td className="px-4 py-3 font-medium">{domain.domain}</td><td className="px-4 py-3">{domain.domain_type}</td><td className="px-4 py-3">{domain.status} · {domain.certificate_status}</td><td className="px-4 py-3">{domain.expected_record ?? "-"}</td><td className="px-4 py-3">{domain.last_error ?? "-"}</td></tr>)}</tbody>
        </table>
      </Panel>
    </div>
  );
}
