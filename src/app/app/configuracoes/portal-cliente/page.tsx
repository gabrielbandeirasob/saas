import { Panel } from "@/components/ui/panel";

export default function CustomerPortalSettingsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Portal do cliente</h1>
      <Panel>
        <form className="grid gap-4 md:grid-cols-2">
          <label className="block space-y-2 text-sm font-medium">
            <span>Slug publico</span>
            <input className="h-10 w-full rounded-md border border-border px-3" defaultValue="empresa-demo" />
          </label>
          <label className="block space-y-2 text-sm font-medium">
            <span>Prazo para reabertura</span>
            <input className="h-10 w-full rounded-md border border-border px-3" defaultValue="7" type="number" />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input defaultChecked type="checkbox" />
            Permitir abertura sem conta
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input defaultChecked type="checkbox" />
            Exigir consentimento LGPD
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" />
            Exigir telefone
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input defaultChecked type="checkbox" />
            Reabrir ao receber resposta do cliente
          </label>
        </form>
      </Panel>
    </div>
  );
}
