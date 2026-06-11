"use client";

import { useActionState } from "react";
import { Plus } from "lucide-react";
import { createTicket } from "@/server/actions/tickets";
import { ticketChannelLabels, ticketChannels, ticketPriorities, ticketPriorityLabels } from "@/lib/tickets/types";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";

type Option = { id: string; name: string };

export function CreateTicketForm({ departments }: { departments: Option[] }) {
  const [state, action, pending] = useActionState(createTicket, { message: "" });

  return (
    <Panel>
      <h2 className="font-semibold">Novo ticket</h2>
      <form action={action} className="mt-4 space-y-4">
        <Field label="Contato" name="contactName" required />
        <Field label="E-mail" name="contactEmail" type="email" />
        <Field label="Telefone" name="contactPhone" />
        <Field label="Assunto" name="subject" required />
        <label className="block space-y-2 text-sm font-medium">
          <span>Descricao</span>
          <textarea
            name="description"
            className="min-h-28 w-full rounded-md border border-border px-3 py-2 outline-none focus:border-primary"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-2 text-sm font-medium">
            <span>Prioridade</span>
            <select name="priority" defaultValue="normal" className="h-10 w-full rounded-md border border-border px-3">
              {ticketPriorities.map((priority) => (
                <option key={priority} value={priority}>
                  {ticketPriorityLabels[priority]}
                </option>
              ))}
            </select>
          </label>
          <label className="block space-y-2 text-sm font-medium">
            <span>Canal</span>
            <select name="channel" defaultValue="manual" className="h-10 w-full rounded-md border border-border px-3">
              {ticketChannels.map((channel) => (
                <option key={channel} value={channel}>
                  {ticketChannelLabels[channel]}
                </option>
              ))}
            </select>
          </label>
        </div>
        <label className="block space-y-2 text-sm font-medium">
          <span>Departamento</span>
          <select name="departmentId" className="h-10 w-full rounded-md border border-border px-3">
            <option value="">Sem departamento</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </label>
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending} className="w-full">
          <Plus size={18} />
          Criar ticket
        </Button>
      </form>
    </Panel>
  );
}
