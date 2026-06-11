import { AdminTablePage } from "@/components/saas-admin/table-page";

export default function Page() {
  return (
    <AdminTablePage
      permission="saas.audit.view"
      title="Logs"
      description="Eventos administrativos e trilha de auditoria SaaS."
      table="saas_audit_logs"
      columns="id, actor_profile_id, tenant_id, action, entity_type, entity_id, created_at"
      labels={["Ator", "Tenant", "Acao", "Entidade", "ID", "Criado"]}
      mapRow={(row) => [row.actor_profile_id, row.tenant_id, row.action, row.entity_type, row.entity_id, date(row.created_at as string)]}
    />
  );
}

function date(value: string) {
  return value ? new Date(value).toLocaleString("pt-BR") : "-";
}
