import { AdminTablePage } from "@/components/saas-admin/table-page";

export default function Page() {
  return (
    <AdminTablePage
      permission="saas.domains.manage"
      title="Dominios"
      description="Dominios customizados, verificacao DNS e protecao contra takeover."
      table="tenant_domains"
      columns="id, tenant_id, domain, domain_type, status, certificate_status, is_primary, last_error"
      labels={["Tenant", "Dominio", "Uso", "Status", "Certificado", "Principal", "Erro"]}
      mapRow={(row) => [row.tenant_id, row.domain, row.domain_type, row.status, row.certificate_status, row.is_primary ? "sim" : "nao", row.last_error]}
    />
  );
}
