"use client";

import { useActionState } from "react";
import { CalendarPlus, Pause, Play, Plus } from "lucide-react";
import {
  createBusinessCalendar,
  createHoliday,
  createSlaPolicy,
  pauseSlaInstance,
  resumeSlaInstance
} from "@/server/actions/sla";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";

export function CalendarForm() {
  const [state, action, pending] = useActionState(createBusinessCalendar, { message: "" });
  return (
    <Panel>
      <h2 className="font-semibold">Novo calendario</h2>
      <form action={action} className="mt-4 space-y-4">
        <Field label="Nome" name="name" required />
        <Field label="Fuso horario" name="timezone" defaultValue="America/Sao_Paulo" required />
        <label className="flex items-center gap-2 text-sm">
          <input name="is24x7" type="checkbox" />
          Funcionamento 24 horas
        </label>
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending}>
          <CalendarPlus size={18} />
          Criar calendario
        </Button>
      </form>
    </Panel>
  );
}

export function HolidayForm() {
  const [state, action, pending] = useActionState(createHoliday, { message: "" });
  return (
    <Panel>
      <h2 className="font-semibold">Novo feriado ou excecao</h2>
      <form action={action} className="mt-4 space-y-4">
        <Field label="Nome" name="name" required />
        <Field label="Data" name="holidayDate" type="date" required />
        <label className="block space-y-2 text-sm font-medium">
          <span>Escopo</span>
          <select name="scope" className="h-10 w-full rounded-md border border-border px-3" defaultValue="company">
            <option value="national">Nacional</option>
            <option value="state">Estadual</option>
            <option value="city">Municipal</option>
            <option value="company">Empresa</option>
            <option value="optional">Ponto facultativo</option>
            <option value="special">Data especial</option>
          </select>
        </label>
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending}>
          <Plus size={18} />
          Criar data
        </Button>
      </form>
    </Panel>
  );
}

export function SlaPolicyForm({
  calendars,
  departments
}: {
  calendars: Array<{ id: string; name: string }>;
  departments: Array<{ id: string; name: string }>;
}) {
  const [state, action, pending] = useActionState(createSlaPolicy, { message: "" });
  return (
    <Panel>
      <h2 className="font-semibold">Nova politica de SLA</h2>
      <form action={action} className="mt-4 grid gap-4 md:grid-cols-2">
        <Field label="Nome" name="name" required />
        <Field label="Prioridade da regra" name="priorityOrder" type="number" defaultValue="100" required />
        <label className="block space-y-2 text-sm font-medium">
          <span>Calendario</span>
          <select name="calendarId" className="h-10 w-full rounded-md border border-border px-3" defaultValue="">
            <option value="">Padrao</option>
            {calendars.map((calendar) => (
              <option key={calendar.id} value={calendar.id}>{calendar.name}</option>
            ))}
          </select>
        </label>
        <label className="block space-y-2 text-sm font-medium">
          <span>Departamento</span>
          <select name="departmentId" className="h-10 w-full rounded-md border border-border px-3" defaultValue="">
            <option value="">Todos</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>{department.name}</option>
            ))}
          </select>
        </label>
        <label className="block space-y-2 text-sm font-medium">
          <span>Canal</span>
          <select name="channel" className="h-10 w-full rounded-md border border-border px-3" defaultValue="">
            <option value="">Todos</option>
            <option value="manual">Manual</option>
            <option value="email">E-mail</option>
            <option value="portal">Portal</option>
            <option value="whatsapp">WhatsApp</option>
          </select>
        </label>
        <label className="block space-y-2 text-sm font-medium">
          <span>Prioridade</span>
          <select name="ticketPriority" className="h-10 w-full rounded-md border border-border px-3" defaultValue="">
            <option value="">Todas</option>
            <option value="low">Baixa</option>
            <option value="normal">Normal</option>
            <option value="high">Alta</option>
            <option value="urgent">Urgente</option>
          </select>
        </label>
        <Field label="Primeira resposta (min)" name="firstResponseMinutes" type="number" defaultValue="60" required />
        <Field label="Resolucao (min)" name="resolutionMinutes" type="number" defaultValue="480" required />
        <Field label="Alerta em (%)" name="nearBreachPercent" type="number" defaultValue="80" required />
        <label className="block space-y-2 text-sm font-medium md:col-span-2">
          <span>Descricao</span>
          <textarea name="description" className="min-h-24 w-full rounded-md border border-border px-3 py-2" />
        </label>
        {state.message ? <p className="text-sm text-muted-foreground md:col-span-2">{state.message}</p> : null}
        <Button disabled={pending} className="md:col-span-2">
          <Plus size={18} />
          Criar politica
        </Button>
      </form>
    </Panel>
  );
}

export function SlaPauseForm({ ticketId, instanceId }: { ticketId: string; instanceId: string }) {
  const [state, action, pending] = useActionState(pauseSlaInstance, { message: "" });
  return (
    <form action={action} className="space-y-2">
      <input name="ticketId" type="hidden" value={ticketId} />
      <input name="instanceId" type="hidden" value={instanceId} />
      <Field label="Motivo da pausa" name="reason" required />
      {state.message ? <p className="text-xs text-muted-foreground">{state.message}</p> : null}
      <Button disabled={pending} className="w-full bg-muted text-foreground">
        <Pause size={16} />
        Pausar SLA
      </Button>
    </form>
  );
}

export function SlaResumeForm({ ticketId, instanceId }: { ticketId: string; instanceId: string }) {
  const [state, action, pending] = useActionState(resumeSlaInstance, { message: "" });
  return (
    <form action={action}>
      <input name="ticketId" type="hidden" value={ticketId} />
      <input name="instanceId" type="hidden" value={instanceId} />
      {state.message ? <p className="mb-2 text-xs text-muted-foreground">{state.message}</p> : null}
      <Button disabled={pending} className="w-full">
        <Play size={16} />
        Retomar SLA
      </Button>
    </form>
  );
}
