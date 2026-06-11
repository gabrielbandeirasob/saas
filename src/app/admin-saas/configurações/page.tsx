import { AdminTablePage } from "@/components/saas-admin/table-page";

export default function Page() {
  return (
    <AdminTablePage
      permission="saas.settings.manage"
      title="Configuracoes globais"
      description="Gateway padrao, trial, grace period, manutencao e branding padrao."
      table="saas_settings"
      columns="key, value, updated_at"
      labels={["Chave", "Valor", "Atualizado"]}
      mapRow={(row) => [row.key, JSON.stringify(row.value), date(row.updated_at as string)]}
    />
  );
}

function date(value: string) {
  return value ? new Date(value).toLocaleString("pt-BR") : "-";
}
