import Link from "next/link";
import { GoalForm } from "@/components/team/team-forms";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

export default async function GoalsPage() {
  let goals = [{ id: "demo-goal", name: "Resolver 100 tickets", goal_type: "individual", indicator: "tickets_resolved", status: "in_progress" }];
  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase.from("performance_goals").select("id,name,goal_type,indicator,status").is("deleted_at", null).order("created_at", { ascending: false });
    goals = data ?? [];
  }
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_440px]">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Metas</h1>
        <Panel>{goals.map((goal) => <Link key={goal.id} href={`/app/metas/${goal.id}`} className="block border-b border-border py-3 last:border-0"><p className="font-medium text-primary">{goal.name}</p><p className="text-sm text-muted-foreground">{goal.goal_type} - {goal.indicator} - {goal.status}</p></Link>)}</Panel>
      </div>
      <GoalForm />
    </div>
  );
}
