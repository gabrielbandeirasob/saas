"use client";

import { useActionState } from "react";
import { BriefcaseBusiness, CalendarClock, Target, ClipboardCheck } from "lucide-react";
import { createGoal, createJobTitle, createPerformanceCycle, createWorkSchedule } from "@/server/actions/team";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";

export function JobTitleForm({ departments }: { departments: Array<{ id: string; name: string }> }) {
  const [state, action, pending] = useActionState(createJobTitle, { message: "" });
  return (
    <Panel>
      <h2 className="font-semibold">Novo cargo</h2>
      <form action={action} className="mt-4 space-y-4">
        <Field label="Nome" name="name" required />
        <Field label="Nivel hierarquico" name="hierarchyLevel" type="number" defaultValue="1" required />
        <label className="block space-y-2 text-sm font-medium">
          <span>Departamento</span>
          <select name="departmentId" className="h-10 w-full rounded-md border border-border px-3" defaultValue="">
            <option value="">Todos</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>{department.name}</option>
            ))}
          </select>
        </label>
        <Field label="Descricao" name="description" />
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending}><BriefcaseBusiness size={18} />Criar cargo</Button>
      </form>
    </Panel>
  );
}

export function WorkScheduleForm() {
  const [state, action, pending] = useActionState(createWorkSchedule, { message: "" });
  return (
    <Panel>
      <h2 className="font-semibold">Nova jornada</h2>
      <form action={action} className="mt-4 space-y-4">
        <Field label="Nome" name="name" required />
        <Field label="Minutos por dia" name="dailyMinutes" type="number" defaultValue="480" required />
        <Field label="Minutos por semana" name="weeklyMinutes" type="number" defaultValue="2400" required />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Entrada prevista" name="expectedStart" type="time" defaultValue="08:00" required />
          <Field label="Saida prevista" name="expectedEnd" type="time" defaultValue="17:00" required />
        </div>
        <Field label="Intervalo em minutos" name="breakMinutes" type="number" defaultValue="60" required />
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending}><CalendarClock size={18} />Criar jornada</Button>
      </form>
    </Panel>
  );
}

export function GoalForm() {
  const [state, action, pending] = useActionState(createGoal, { message: "" });
  return (
    <Panel>
      <h2 className="font-semibold">Nova meta</h2>
      <form action={action} className="mt-4 grid gap-4 md:grid-cols-2">
        <Field label="Nome" name="name" required />
        <label className="block space-y-2 text-sm font-medium">
          <span>Tipo</span>
          <select name="goalType" className="h-10 w-full rounded-md border border-border px-3" defaultValue="individual">
            <option value="individual">Individual</option>
            <option value="team">Equipe</option>
            <option value="department">Departamento</option>
            <option value="job_title">Cargo</option>
            <option value="global">Global</option>
          </select>
        </label>
        <Field label="Indicador" name="indicator" defaultValue="tickets_resolved" required />
        <Field label="Valor esperado" name="expectedValue" type="number" defaultValue="100" required />
        <Field label="Valor minimo" name="minimumValue" type="number" defaultValue="80" />
        <Field label="Excelencia" name="excellenceValue" type="number" defaultValue="120" />
        <Field label="Unidade" name="unit" defaultValue="tickets" required />
        <Field label="Inicio" name="startsOn" type="date" required />
        <Field label="Fim" name="endsOn" type="date" required />
        <Field label="Forma de calculo" name="calculationMethod" defaultValue="calculated_from_tickets" required />
        {state.message ? <p className="text-sm text-muted-foreground md:col-span-2">{state.message}</p> : null}
        <Button disabled={pending} className="md:col-span-2"><Target size={18} />Criar meta</Button>
      </form>
    </Panel>
  );
}

export function PerformanceCycleForm() {
  const [state, action, pending] = useActionState(createPerformanceCycle, { message: "" });
  return (
    <Panel>
      <h2 className="font-semibold">Novo ciclo</h2>
      <form action={action} className="mt-4 grid gap-4 md:grid-cols-2">
        <Field label="Nome" name="name" required />
        <Field label="Inicio do ciclo" name="startsOn" type="date" required />
        <Field label="Fim do ciclo" name="endsOn" type="date" required />
        <Field label="Periodo avaliado inicio" name="periodStart" type="date" required />
        <Field label="Periodo avaliado fim" name="periodEnd" type="date" required />
        {state.message ? <p className="text-sm text-muted-foreground md:col-span-2">{state.message}</p> : null}
        <Button disabled={pending} className="md:col-span-2"><ClipboardCheck size={18} />Criar ciclo</Button>
      </form>
    </Panel>
  );
}
