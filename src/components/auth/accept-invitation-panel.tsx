"use client";

import { useActionState } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { acceptInvitation } from "@/server/actions/invitations";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";

export function AcceptInvitationPanel({ token }: { token?: string }) {
  const [state, action, pending] = useActionState(acceptInvitation, { message: "" });

  return (
    <section className="w-full max-w-md rounded-md border border-border bg-white p-6 shadow-panel">
      <p className="text-sm font-medium text-primary">Convite</p>
      <h1 className="mt-2 text-2xl font-semibold">Aceitar convite</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Defina sua senha para concluir o acesso ao tenant da sua empresa.
      </p>
      <form action={action} className="mt-5 space-y-4">
        <input name="token" type="hidden" value={token ?? ""} />
        <Field
          label="Senha"
          name="password"
          type="password"
          autoComplete="new-password"
          required
        />
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button className="w-full" disabled={pending || !token}>
          <KeyRound size={18} />
          Aceitar convite
        </Button>
      </form>
      <Link className="mt-5 inline-flex text-sm font-medium text-primary" href="/login">
        Voltar para login
      </Link>
    </section>
  );
}
