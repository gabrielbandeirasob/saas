"use client";

import { useActionState } from "react";
import { Send } from "lucide-react";
import { replyTicket } from "@/server/actions/tickets";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/ui/panel";

export function TicketReplyForm({ ticketId }: { ticketId: string }) {
  const [state, action, pending] = useActionState(replyTicket, { message: "" });

  return (
    <Panel>
      <h2 className="font-semibold">Responder</h2>
      <form action={action} className="mt-4 space-y-4">
        <input name="ticketId" type="hidden" value={ticketId} />
        <label className="block space-y-2 text-sm font-medium">
          <span>Mensagem</span>
          <textarea
            name="body"
            required
            className="min-h-32 w-full rounded-md border border-border px-3 py-2 outline-none focus:border-primary"
          />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input name="isPrivate" type="checkbox" />
          Nota interna
        </label>
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending} className="w-full">
          <Send size={18} />
          Registrar resposta
        </Button>
      </form>
    </Panel>
  );
}
