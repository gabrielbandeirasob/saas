import { Panel } from "@/components/ui/panel";

export default function TimeClosingsPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Fechamentos de ponto</h1>
      <Panel>
        <p className="text-sm text-muted-foreground">
          Periodos podem ficar abertos, em revisao, fechados ou reabertos. Alteracoes apos fechamento exigem permissao e justificativa.
        </p>
      </Panel>
    </div>
  );
}
