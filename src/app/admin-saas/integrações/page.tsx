import { AdminTablePage } from "@/components/saas-admin/table-page";

export default function Page() {
  return (
    <AdminTablePage
      permission="saas.health.view"
      title="Integracoes"
      description="Monitoramento de conectores por tenant sem expor credenciais."
      table="integrations"
      columns="id, tenant_id, name, kind, provider, status, last_error, updated_at"
      labels={["Tenant", "Nome", "Tipo", "Provider", "Status", "Erro"]}
      mapRow={(row) => [row.tenant_id, row.name, row.kind, row.provider, row.status, row.last_error]}
    />
  );
}
