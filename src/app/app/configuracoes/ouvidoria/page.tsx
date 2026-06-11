import { Panel } from "@/components/ui/panel";

export default function OmbudsmanSettingsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Ouvidoria</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="font-semibold">Politicas</h2>
          <form className="mt-4 space-y-3 text-sm">
            <label className="flex items-center gap-2">
              <input defaultChecked type="checkbox" />
              Permitir manifestacao anonima
            </label>
            <label className="flex items-center gap-2">
              <input defaultChecked type="checkbox" />
              Permitir manifestacao sigilosa
            </label>
            <label className="block space-y-2 font-medium">
              <span>SLA padrao em horas</span>
              <input className="h-10 w-full rounded-md border border-border px-3" defaultValue="72" type="number" />
            </label>
          </form>
        </Panel>
        <Panel>
          <h2 className="font-semibold">Tipos habilitados</h2>
          <div className="mt-4 grid gap-2 text-sm">
            {["Reclamacao", "Denuncia", "Sugestao", "Elogio", "Solicitacao"].map((type) => (
              <label key={type} className="flex items-center gap-2">
                <input defaultChecked type="checkbox" />
                {type}
              </label>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
