import { AdminTablePage } from "@/components/saas-admin/table-page";

export default function Page() {
  return (
    <AdminTablePage
      permission="saas.usage.view"
      title="Uso e limites"
      description="Contadores reconciliaveis e limites por plano ou override manual."
      table="tenant_usage_counters"
      columns="id, tenant_id, metric, used_value, period_start, period_end, updated_at"
      labels={["Tenant", "Metrica", "Uso", "Periodo", "Atualizado"]}
      mapRow={(row) => [row.tenant_id, row.metric, row.used_value, `${date(row.period_start as string | null)} - ${date(row.period_end as string | null)}`, date(row.updated_at as string)]}
    />
  );
}

function date(value: string | null) {
  return value ? new Date(value).toLocaleDateString("pt-BR") : "-";
}
