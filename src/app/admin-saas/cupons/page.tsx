import { AdminTablePage } from "@/components/saas-admin/table-page";

export default function Page() {
  return (
    <AdminTablePage
      permission="saas.coupons.manage"
      title="Cupons"
      description="Descontos validados no servidor, com limite de uso e escopo por plano/ciclo."
      table="billing_coupons"
      columns="id, code, name, discount_type, percent_off, amount_off_cents, currency, status, valid_until"
      labels={["Codigo", "Nome", "Tipo", "Desconto", "Status", "Validade"]}
      mapRow={(row) => [row.code, row.name, row.discount_type, row.discount_type === "percent" ? `${row.percent_off}%` : money(row.amount_off_cents as number, row.currency as string), row.status, date(row.valid_until as string | null)]}
    />
  );
}

function money(value: number, currency = "BRL") {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency }).format((value ?? 0) / 100);
}

function date(value: string | null) {
  return value ? new Date(value).toLocaleDateString("pt-BR") : "-";
}
