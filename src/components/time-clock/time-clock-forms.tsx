"use client";

import { useActionState, useTransition } from "react";
import { Check, Clock, Send } from "lucide-react";
import { decideClockAdjustment, registerClockEntry, requestClockAdjustment } from "@/server/actions/time-clock";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";

export function ClockButton({ label }: { label: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      disabled={pending}
      onClick={() => startTransition(async () => { await registerClockEntry(); })}
      type="button"
      className="w-full"
    >
      <Clock size={18} />
      {pending ? "Registrando..." : label}
    </Button>
  );
}

export function AdjustmentRequestForm() {
  const [state, action, pending] = useActionState(requestClockAdjustment, { message: "" });
  return (
    <Panel>
      <h2 className="font-semibold">Solicitar ajuste</h2>
      <form action={action} className="mt-4 space-y-4">
        <label className="block space-y-2 text-sm font-medium">
          <span>Tipo</span>
          <select name="requestedEntryType" className="h-10 w-full rounded-md border border-border px-3">
            <option value="clock_in">Entrada</option>
            <option value="break_start">Inicio de intervalo</option>
            <option value="break_end">Fim de intervalo</option>
            <option value="clock_out">Saida</option>
          </select>
        </label>
        <Field label="Horario solicitado" name="requestedAt" type="datetime-local" required />
        <label className="block space-y-2 text-sm font-medium">
          <span>Justificativa</span>
          <textarea name="justification" className="min-h-24 w-full rounded-md border border-border px-3 py-2" required />
        </label>
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending}><Send size={18} />Enviar ajuste</Button>
      </form>
    </Panel>
  );
}

export function AdjustmentDecisionForm({ requestId }: { requestId: string }) {
  const [state, action, pending] = useActionState(decideClockAdjustment, { message: "" });
  return (
    <form action={action} className="flex flex-wrap gap-2">
      <input name="requestId" type="hidden" value={requestId} />
      <input name="reason" className="h-9 rounded-md border border-border px-2 text-sm" placeholder="Motivo" required />
      <button name="decision" value="approved" disabled={pending} className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-3 text-sm font-medium text-primary-foreground">
        <Check size={14} />
        Aprovar
      </button>
      <button name="decision" value="rejected" disabled={pending} className="h-9 rounded-md border border-border px-3 text-sm">
        Rejeitar
      </button>
      {state.message ? <p className="basis-full text-xs text-muted-foreground">{state.message}</p> : null}
    </form>
  );
}
