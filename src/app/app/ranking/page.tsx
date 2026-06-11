import { Panel } from "@/components/ui/panel";
import { buildResponsibleRanking } from "@/lib/performance/engine";

export default function RankingPage() {
  const ranking = buildResponsibleRanking([
    { employeeId: "Admin Demo", score: 91, sampleSize: 20, comparableGroup: "Atendimento" },
    { employeeId: "Analista Demo", score: 86, sampleSize: 18, comparableGroup: "Atendimento" }
  ], 10);
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Ranking</h1>
      <Panel>
        <p className="text-sm text-muted-foreground">Ranking e opcional e deve ser usado apenas como indicador auxiliar com amostra minima e grupos comparaveis.</p>
        <div className="mt-4 space-y-2">
          {ranking.map((row) => <div key={row.employeeId} className="flex justify-between rounded-md bg-muted p-3 text-sm"><span>{row.position}. {row.employeeId}</span><span>{row.score}</span></div>)}
        </div>
      </Panel>
    </div>
  );
}
