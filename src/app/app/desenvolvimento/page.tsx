import { Panel } from "@/components/ui/panel";

export default function DevelopmentPlansPage() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Planos de desenvolvimento</h1>
      <Panel>
        <p className="text-sm text-muted-foreground">
          Planos individuais vinculam objetivos, competencias, acoes, responsaveis, prazos, evidencias e resultados esperados.
        </p>
      </Panel>
    </div>
  );
}
