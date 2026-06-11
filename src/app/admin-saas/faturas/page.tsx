import { AdminTablePage } from "@/components/saas-admin/table-page";

export default function Page() {
  return (
    <AdminTablePage
      permission="saas.billing.view"
      title="Faturas"
      description="Historico financeiro com idempotencia, status e links externos."
      table="billing_invoices"
      columns="id, invoice_number, tenant_id, status, net_amount_cents, currency, due_at, paid_at"
      labels={["Numero", "Tenant", "Status", "Valor", "Vencimento", "Pagamento"]}
      mapRow={(row) => [row.invoice_number, row.tenant_id, row.status, money(row.net_amount_cents as number, row.currency as string), date(row.due_at as string | null), date(row.paid_at as string | null)]}
    />
  );
}

function money(value: number, currency = "BRL") {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format((value ?? 0) / 100);
}

function date(value: string | null) {
  return value ? new Date(value).toLocaleDateString("pt-BR") : "-";
}
