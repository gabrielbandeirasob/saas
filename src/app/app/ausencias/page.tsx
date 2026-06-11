import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

export default async function AbsencesPage() {
  let absences = [{ id: "demo-absence", absence_type: "vacation", starts_on: "2026-07-01", ends_on: "2026-07-15", status: "approved" }];
  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase.from("employee_absences").select("id,absence_type,starts_on,ends_on,status").order("starts_on", { ascending: false }).limit(50);
    absences = data ?? [];
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Ausencias e afastamentos</h1>
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-border bg-muted text-left"><tr><th className="px-4 py-3">Tipo</th><th className="px-4 py-3">Inicio</th><th className="px-4 py-3">Fim</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>{absences.map((absence) => <tr key={absence.id} className="border-b border-border last:border-0"><td className="px-4 py-3">{absence.absence_type}</td><td className="px-4 py-3">{absence.starts_on}</td><td className="px-4 py-3">{absence.ends_on}</td><td className="px-4 py-3">{absence.status}</td></tr>)}</tbody>
        </table>
      </Panel>
    </div>
  );
}
