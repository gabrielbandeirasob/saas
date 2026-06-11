import Link from "next/link";
import { ClockButton } from "@/components/time-clock/time-clock-forms";
import { Panel } from "@/components/ui/panel";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";
import { requireAppSession } from "@/lib/auth/session";
import { calculateDailySummary, nextClockEntryType } from "@/lib/time-clock/engine";
import type { ClockEntry } from "@/lib/time-clock/types";

export default async function TimeClockPage() {
  const session = await requireAppSession();
  const today = new Date().toISOString().slice(0, 10);
  let entries: ClockEntry[] = [
    { entryType: "clock_in", occurredAt: new Date(`${today}T08:00:00`) }
  ];

  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const { data: employee } = await supabase.from("employee_profiles").select("id").eq("profile_id", session.userId).maybeSingle();
    if (employee) {
      const { data } = await supabase
        .from("time_clock_entries")
        .select("entry_type, occurred_at")
        .eq("employee_profile_id", employee.id)
        .eq("local_date", today)
        .eq("status", "valid")
        .order("occurred_at");
      entries = (data ?? []).map((row) => ({ entryType: row.entry_type, occurredAt: new Date(row.occurred_at) })) as ClockEntry[];
    } else {
      entries = [];
    }
  }

  const next = nextClockEntryType(entries);
  const summary = calculateDailySummary(entries, {
    weekday: new Date().getDay(),
    expectedStart: "08:00",
    expectedEnd: "17:00",
    breakMinutes: 60,
    expectedMinutes: 480,
    isWorkday: true,
    lateToleranceMinutes: 5,
    earlyLeaveToleranceMinutes: 5,
    overtimeToleranceMinutes: 10
  });
  const labelMap = {
    clock_in: "Registrar entrada",
    break_start: "Iniciar intervalo",
    break_end: "Finalizar intervalo",
    clock_out: "Registrar saida",
    extra_in: "Entrada extra",
    extra_out: "Saida extra"
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="space-y-4">
        <div>
          <h1 className="text-2xl font-semibold">Registro de ponto</h1>
          <p className="mt-1 text-sm text-muted-foreground">Fuso horario: America/Sao_Paulo</p>
        </div>
        <Panel>
          <p className="text-sm text-muted-foreground">Total trabalhado hoje</p>
          <p className="mt-2 text-4xl font-semibold">{Math.floor(summary.workedMinutes / 60)}h {summary.workedMinutes % 60}min</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-md bg-muted p-3"><p className="text-xs text-muted-foreground">Intervalos</p><p className="font-semibold">{summary.breakMinutes} min</p></div>
            <div className="rounded-md bg-muted p-3"><p className="text-xs text-muted-foreground">Saldo</p><p className="font-semibold">{summary.balanceMinutes} min</p></div>
            <div className="rounded-md bg-muted p-3"><p className="text-xs text-muted-foreground">Atraso</p><p className="font-semibold">{summary.lateMinutes} min</p></div>
          </div>
        </Panel>
        <Panel className="overflow-x-auto p-0">
          <table className="w-full min-w-[520px] text-sm">
            <thead className="border-b border-border bg-muted text-left"><tr><th className="px-4 py-3">Tipo</th><th className="px-4 py-3">Horario</th></tr></thead>
            <tbody>
              {entries.map((entry, index) => (
                <tr key={`${entry.entryType}-${index}`} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">{entry.entryType}</td>
                  <td className="px-4 py-3">{entry.occurredAt.toLocaleTimeString("pt-BR")}</td>
                </tr>
              ))}
              {entries.length === 0 ? <tr><td className="px-4 py-6 text-center text-muted-foreground" colSpan={2}>Sem registros hoje.</td></tr> : null}
            </tbody>
          </table>
        </Panel>
      </div>
      <div className="space-y-4">
        <Panel>
          <p className="text-sm text-muted-foreground">Proxima acao</p>
          <h2 className="mt-1 text-xl font-semibold">{labelMap[next]}</h2>
          <div className="mt-4"><ClockButton label={labelMap[next]} /></div>
        </Panel>
        <Panel>
          <div className="grid gap-2 text-sm">
            <Link className="text-primary hover:underline" href="/app/ponto/espelho">Espelho de ponto</Link>
            <Link className="text-primary hover:underline" href="/app/ponto/ajustes">Solicitar ajuste</Link>
            <Link className="text-primary hover:underline" href="/app/ponto/fechamentos">Fechamentos</Link>
          </div>
        </Panel>
      </div>
    </div>
  );
}
