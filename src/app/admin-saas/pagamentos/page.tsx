import { AdminTablePage } from "@/components/saas-admin/table-page";

export default function Page() {
  return (
    <AdminTablePage
      permission="saas.billing.view"
      title="Pagamentos"
      description="Pagamentos, gateway, idempotencia e retorno oficial do provedor."
      table="billing_payments"
      columns="id, tenant_id, gateway, external_payment_id, status, amount_cents, currency, created_at"
      labels={["Tenant", "Gateway", "Externo", "Status", "Valor", "Criado"]}
      mapRow={(row) => [row.tenant_id, row.gateway, row.external_payment_id, row.status, money(row.amount_cents as number, row.currency as string), date(row.created_at as string)]}
    />
  );
}

function money(value: number, currency = "BRL") {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format((value ?? 0) / 100);
}

function date(value: string) {
  return value ? new Date(value).toLocaleDateString("pt-BR") : "-";
}
