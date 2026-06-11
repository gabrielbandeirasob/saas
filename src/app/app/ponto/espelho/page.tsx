import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { requireAppSession } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export default async function TimesheetPage() {
  const session = await requireAppSession();
  let summaries = [{ work_date: new Date().toISOString().slice(0, 10), expected_minutes: 480, worked_minutes: 480, break_minutes: 60, balance_minutes: 0 }];
  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data: employee } = await supabase.from("employee_profiles").select("id").eq("profile_id", session.userId).maybeSingle();
    if (employee) {
      const { data } = await supabase.from("time_clock_daily_summaries").select("work_date,expected_minutes,worked_minutes,break_minutes,balance_minutes").eq("employee_profile_id", employee.id).order("work_date", { ascending: false }).limit(31);
      summaries = data ?? [];
    }
  }
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-semibold">Espelho de ponto</h1>
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-border bg-muted text-left"><tr><th className="px-4 py-3">Dia</th><th className="px-4 py-3">Previsto</th><th className="px-4 py-3">Trabalhado</th><th className="px-4 py-3">Intervalo</th><th className="px-4 py-3">Saldo</th></tr></thead>
          <tbody>{summaries.map((row) => <tr key={row.work_date} className="border-b border-border last:border-0"><td className="px-4 py-3">{row.work_date}</td><td className="px-4 py-3">{row.expected_minutes} min</td><td className="px-4 py-3">{row.worked_minutes} min</td><td className="px-4 py-3">{row.break_minutes} min</td><td className="px-4 py-3">{row.balance_minutes} min</td></tr>)}</tbody>
        </table>
      </Panel>
    </div>
  );
}
