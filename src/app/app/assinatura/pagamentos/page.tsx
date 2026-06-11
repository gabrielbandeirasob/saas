import { Panel } from "@/components/ui/panel";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function PaymentsPage() {
  const session = await requireAppSession();
  await requirePermission("billing.view_invoices");
  const supabase = await createClient();
  const { data } = await supabase
    .from("billing_payments")
    .select("gateway, external_payment_id, status, amount_cents, currency, created_at")
    .eq("tenant_id", session.tenantId)
    .order("created_at", { ascending: false });

  return (
    <div>
      <div className="mb-6"><p className="text-sm font-medium text-primary">Assinatura</p><h1 className="text-2xl font-semibold">Pagamentos</h1></div>
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[680px] text-sm">
          <thead className="border-b border-border bg-muted/70 text-left"><tr><th className="px-4 py-3">Gateway</th><th className="px-4 py-3">ID externo</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Valor</th><th className="px-4 py-3">Criado</th></tr></thead>
          <tbody>{(data ?? []).map((payment) => <tr key={`${payment.gateway}-${payment.external_payment_id}-${payment.created_at}`} className="border-b border-border last:border-0"><td className="px-4 py-3">{payment.gateway}</td><td className="px-4 py-3">{payment.external_payment_id ?? "-"}</td><td className="px-4 py-3">{payment.status}</td><td className="px-4 py-3">{money(payment.amount_cents, payment.currency)}</td><td className="px-4 py-3">{date(payment.created_at)}</td></tr>)}</tbody>
        </table>
      </Panel>
    </div>
  );
}

function money(value: number, currency: string) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format(value / 100);
}

function date(value: string) {
  return value ? new Date(value).toLocaleDateString("pt-BR") : "-";
}
