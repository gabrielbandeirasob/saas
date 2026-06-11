import { Panel } from "@/components/ui/panel";
import { demoProfiles, demoTickets } from "@/lib/demo/data";

export default function TeamDashboardPage() {
  const active = demoProfiles.length;
  const backlog = demoTickets.filter((ticket) => !["resolved", "closed"].includes(ticket.status)).length;
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Dashboard da equipe</h1>
      <div className="grid gap-4 md:grid-cols-4">
        <Panel><p className="text-sm text-muted-foreground">Ativos</p><p className="mt-2 text-2xl font-semibold">{active}</p></Panel>
        <Panel><p className="text-sm text-muted-foreground">Online</p><p className="mt-2 text-2xl font-semibold">1</p></Panel>
        <Panel><p className="text-sm text-muted-foreground">Em intervalo</p><p className="mt-2 text-2xl font-semibold">0</p></Panel>
        <Panel><p className="text-sm text-muted-foreground">Backlog</p><p className="mt-2 text-2xl font-semibold">{backlog}</p></Panel>
      </div>
      <Panel>
        <h2 className="font-semibold">Carga de trabalho</h2>
        <div className="mt-4 space-y-2">
          {demoProfiles.map((profile) => <div key={profile.id} className="rounded-md bg-muted p-3 text-sm">{profile.full_name}: {backlog} tickets em aberto</div>)}
        </div>
      </Panel>
    </div>
  );
}
