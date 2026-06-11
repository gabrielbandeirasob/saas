import { Panel } from "@/components/ui/panel";

export default function SatisfactionSettingsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Satisfacao</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel>
          <h2 className="font-semibold">Envio</h2>
          <form className="mt-4 space-y-3 text-sm">
            <label className="flex items-center gap-2">
              <input defaultChecked type="checkbox" />
              Enviar pesquisa ao resolver chamado
            </label>
            <label className="block space-y-2 font-medium">
              <span>Expiracao do link em dias</span>
              <input className="h-10 w-full rounded-md border border-border px-3" defaultValue="15" type="number" />
            </label>
          </form>
        </Panel>
        <Panel>
          <h2 className="font-semibold">Perguntas padrao</h2>
          <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
            <li>Nota de 1 a 5 para o atendimento.</li>
            <li>Confirmacao se a demanda foi resolvida.</li>
            <li>Motivo e comentario opcional.</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}
