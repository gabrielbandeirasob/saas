"use client";

import { useActionState } from "react";
import { RotateCcw, Send } from "lucide-react";
import { reopenCustomerTicket, replyCustomerTicket } from "@/server/actions/portal";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

export function CustomerTicketReplyForm({ ticketId }: { ticketId: string }) {
  const [state, action, pending] = useActionState(replyCustomerTicket, { message: "" });

  return (
    <Panel>
      <h2 className="font-semibold">Responder chamado</h2>
      <form action={action} className="mt-4 space-y-4">
        <input name="ticketId" type="hidden" value={ticketId} />
        <label className="block space-y-2 text-sm font-medium">
          <span>Mensagem</span>
          <textarea
            name="body"
            required
            className="min-h-28 w-full rounded-md border border-border px-3 py-2 outline-none focus:border-primary"
          />
        </label>
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending} className="w-full">
          <Send size={18} />
          Enviar resposta
        </Button>
      </form>
    </Panel>
  );
}

export function CustomerReopenForm({ ticketId }: { ticketId: string }) {
  const [state, action, pending] = useActionState(reopenCustomerTicket, { message: "" });

  return (
    <Panel>
      <h2 className="font-semibold">Reabrir chamado</h2>
      <form action={action} className="mt-4 space-y-4">
        <input name="ticketId" type="hidden" value={ticketId} />
        <label className="block space-y-2 text-sm font-medium">
          <span>Motivo</span>
          <textarea
            name="reason"
            required
            className="min-h-24 w-full rounded-md border border-border px-3 py-2 outline-none focus:border-primary"
          />
        </label>
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending} className="w-full">
          <RotateCcw size={18} />
          Solicitar reabertura
        </Button>
      </form>
    </Panel>
  );
}
