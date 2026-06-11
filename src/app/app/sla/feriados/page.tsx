import { HolidayForm } from "@/components/sla/sla-forms";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

export default async function HolidaysPage() {
  let holidays = [
    { id: "demo-holiday", name: "Confraternizacao Universal", holiday_date: "2026-01-01", scope: "national" }
  ];

  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("holidays")
      .select("id, name, holiday_date, scope")
      .eq("is_active", true)
      .order("holiday_date");
    holidays = data ?? [];
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Feriados e excecoes</h1>
        <Panel className="overflow-x-auto p-0">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="border-b border-border bg-muted text-left">
              <tr>
                <th className="px-4 py-3">Data</th>
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">Escopo</th>
              </tr>
            </thead>
            <tbody>
              {holidays.map((holiday) => (
                <tr key={holiday.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">{holiday.holiday_date}</td>
                  <td className="px-4 py-3 font-medium">{holiday.name}</td>
                  <td className="px-4 py-3">{holiday.scope}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
      <HolidayForm />
    </div>
  );
}
