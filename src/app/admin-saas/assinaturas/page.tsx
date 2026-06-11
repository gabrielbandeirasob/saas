import { AdminTablePage } from "@/components/saas-admin/table-page";

export default function Page() {
  return (
    <AdminTablePage
      permission="saas.billing.view"
      title="Assinaturas"
      description="Status, ciclo, trial, valor, proxima cobranca e alteracoes agendadas."
      table="tenant_subscriptions"
      columns="id, tenant_id, status, billing_cycle, amount_cents, currency, next_billing_at, cancel_at_period_end, created_at"
      labels={["Tenant", "Status", "Ciclo", "Valor", "Proxima cobranca", "Cancelar no fim"]}
      mapRow={(row) => [row.tenant_id, row.status, row.billing_cycle, money(Number(row.amount_cents ?? 0), String(row.currency ?? "BRL")), date(typeof row.next_billing_at === "string" ? row.next_billing_at : null), row.cancel_at_period_end ? "sim" : "nao"]}
    />
  );
}

function money(value: number, currency = "BRL") {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format((value ?? 0) / 100);
}

function date(value: string | null) {
  return value ? new Date(value).toLocaleDateString("pt-BR") : "-";
}
