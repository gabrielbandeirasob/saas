import Link from "next/link";
import { PerformanceCycleForm } from "@/components/team/team-forms";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

export default async function PerformancePage() {
  let cycles = [{ id: "demo-cycle", name: "Ciclo 2026", status: "planned", starts_on: "2026-01-01", ends_on: "2026-12-31" }];
  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase.from("performance_cycles").select("id,name,status,starts_on,ends_on").is("deleted_at", null).order("starts_on", { ascending: false });
    cycles = data ?? [];
  }
  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_440px]">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Avaliacoes</h1>
        <Panel>{cycles.map((cycle) => <Link key={cycle.id} href={`/app/avaliacoes/${cycle.id}`} className="block border-b border-border py-3 last:border-0"><p className="font-medium text-primary">{cycle.name}</p><p className="text-sm text-muted-foreground">{cycle.starts_on} a {cycle.ends_on} - {cycle.status}</p></Link>)}</Panel>
      </div>
      <PerformanceCycleForm />
    </div>
  );
}
