import { Panel } from "@/components/ui/panel";

export default function BrandingSettingsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Personalizacao</h1>
      <Panel>
        <form className="grid gap-4 md:grid-cols-2">
          <label className="block space-y-2 text-sm font-medium">
            <span>Nome exibido</span>
            <input className="h-10 w-full rounded-md border border-border px-3" defaultValue="Atende SaaS" />
          </label>
          <label className="block space-y-2 text-sm font-medium">
            <span>Cor primaria</span>
            <input className="h-10 w-full rounded-md border border-border px-3" defaultValue="#0f8a8a" />
          </label>
          <label className="block space-y-2 text-sm font-medium md:col-span-2">
            <span>Texto de boas-vindas</span>
            <textarea
              className="min-h-24 w-full rounded-md border border-border px-3 py-2"
              defaultValue="Abra e acompanhe suas solicitacoes com seguranca."
            />
          </label>
        </form>
      </Panel>
    </div>
  );
}
