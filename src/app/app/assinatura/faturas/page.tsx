import { Panel } from "@/components/ui/panel";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function InvoicesPage() {
  const session = await requireAppSession();
  await requirePermission("billing.view_invoices");
  const supabase = await createClient();
  const { data } = await supabase
    .from("billing_invoices")
    .select("invoice_number, status, net_amount_cents, currency, due_at, paid_at, external_url")
    .eq("tenant_id", session.tenantId)
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="mb-6"><p className="text-sm font-medium text-primary">Assinatura</p><h1 className="text-2xl font-semibold">Faturas</h1></div>
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-border bg-muted/70 text-left"><tr><th className="px-4 py-3">Numero</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Valor</th><th className="px-4 py-3">Vencimento</th><th className="px-4 py-3">Link</th></tr></thead>
          <tbody>
            {(data ?? []).map((invoice) => (
              <tr key={invoice.invoice_number} className="border-b border-border last:border-0">
                <td className="px-4 py-3 font-medium">{invoice.invoice_number}</td>
                <td className="px-4 py-3">{invoice.status}</td>
                <td className="px-4 py-3">{money(invoice.net_amount_cents, invoice.currency)}</td>
                <td className="px-4 py-3">{date(invoice.due_at)}</td>
                <td className="px-4 py-3">{invoice.external_url ? <a className="text-primary" href={invoice.external_url}>Abrir</a> : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
    </div>
  );
}

function money(value: number, currency: string) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(value / 100);
}

function date(value: string | null) {
  return value ? new Date(value).toLocaleDateString("pt-BR") : "-";
}
