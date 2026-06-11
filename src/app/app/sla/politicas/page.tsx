import { SlaPolicyForm } from "@/components/sla/sla-forms";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { demoDepartments } from "@/lib/demo/data";
import { createClient } from "@/lib/supabase/server";

function firstRelation<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

export default async function SlaPoliciesPage() {
  let policies: Array<{
    id: string;
    name: string;
    priority_order: number;
    channel: string | null;
    ticket_priority: string | null;
    departments?: { name: string } | { name: string }[] | null;
  }> = [
    { id: "demo-policy", name: "Padrao atendimento", priority_order: 100, channel: null, ticket_priority: null }
  ];
  let calendars = [{ id: "demo-calendar", name: "Horario comercial" }];
  let departments = demoDepartments.map(({ id, name }) => ({ id, name }));

  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const [{ data: policyRows }, { data: calendarRows }, { data: departmentRows }] = await Promise.all([
      supabase
        .from("sla_policies")
        .select("id, name, priority_order, channel, ticket_priority, departments(name)")
        .is("deleted_at", null)
        .order("priority_order"),
      supabase.from("business_calendars").select("id, name").is("deleted_at", null).order("name"),
      supabase.from("departments").select("id, name").eq("is_active", true).order("name")
    ]);
    policies = policyRows ?? [];
    calendars = calendarRows ?? [];
    departments = departmentRows ?? [];
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold">Politicas de SLA</h1>
        <Panel className="overflow-x-auto p-0">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="border-b border-border bg-muted text-left">
              <tr>
                <th className="px-4 py-3">Prioridade</th>
                <th className="px-4 py-3">Nome</th>
                <th className="px-4 py-3">Departamento</th>
                <th className="px-4 py-3">Canal</th>
                <th className="px-4 py-3">Prioridade ticket</th>
              </tr>
            </thead>
            <tbody>
              {policies.map((policy) => (
                <tr key={policy.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">{policy.priority_order}</td>
                  <td className="px-4 py-3 font-medium">{policy.name}</td>
                  <td className="px-4 py-3">{firstRelation(policy.departments)?.name ?? "Todos"}</td>
                  <td className="px-4 py-3">{policy.channel ?? "Todos"}</td>
                  <td className="px-4 py-3">{policy.ticket_priority ?? "Todas"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
      <SlaPolicyForm calendars={calendars} departments={departments} />
    </div>
  );
}
