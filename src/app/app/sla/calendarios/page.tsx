import { CalendarForm } from "@/components/sla/sla-forms";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

export default async function BusinessCalendarsPage() {
  let calendars = [
    { id: "demo-calendar", name: "Horario comercial", timezone: "America/Sao_Paulo", is_24x7: false }
  ];

  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("business_calendars")
      .select("id, name, timezone, is_24x7")
      .is("deleted_at", null)
      .order("name");
    calendars = data ?? [];
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Calendarios de atendimento</h1>
        <Panel className="overflow-x-auto p-0">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="border-b border-border bg-muted text-left">
              <tr>
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">Fuso</th>
                <th className="px-4 py-3">24 horas</th>
              </tr>
            </thead>
            <tbody>
              {calendars.map((calendar) => (
                <tr key={calendar.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium">{calendar.name}</td>
                  <td className="px-4 py-3">{calendar.timezone}</td>
                  <td className="px-4 py-3">{calendar.is_24x7 ? "Sim" : "Nao"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
      <CalendarForm />
    </div>
  );
}
