"use client";

import { useActionState } from "react";
import { LogIn, Save, Send, UserPlus } from "lucide-react";
import {
  loginPortalCustomer,
  registerPortalCustomer,
  requestPortalPasswordReset,
  updatePortalProfile
} from "@/server/actions/portal";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Panel } from "@/components/ui/panel";

export function CustomerLoginForm({ tenantSlug }: { tenantSlug: string }) {
  const [state, action, pending] = useActionState(loginPortalCustomer, { message: "" });

  return (
    <Panel className="w-full max-w-md">
      <h1 className="text-2xl font-semibold">Entrar no portal</h1>
      <form action={action} className="mt-5 space-y-4">
        <input name="tenantSlug" type="hidden" value={tenantSlug} />
        <Field label="E-mail" name="email" type="email" required />
        <Field label="Senha" name="password" type="password" required />
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending} className="w-full">
          <LogIn size={18} />
          Entrar
        </Button>
      </form>
    </Panel>
  );
}

export function CustomerRegisterForm({ tenantSlug }: { tenantSlug: string }) {
  const [state, action, pending] = useActionState(registerPortalCustomer, { message: "" });

  return (
    <Panel className="w-full max-w-md">
      <h1 className="text-2xl font-semibold">Criar conta</h1>
      <form action={action} className="mt-5 space-y-4">
        <input name="tenantSlug" type="hidden" value={tenantSlug} />
        <Field label="Nome" name="fullName" required />
        <Field label="E-mail" name="email" type="email" required />
        <Field label="Telefone" name="phone" />
        <Field label="Senha" name="password" type="password" minLength={8} required />
        <label className="flex items-start gap-2 text-sm text-muted-foreground">
          <input name="consent" type="checkbox" required className="mt-1" />
          Aceito o cadastro no portal e o uso dos meus dados para atendimento.
        </label>
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending} className="w-full">
          <UserPlus size={18} />
          Criar conta
        </Button>
      </form>
    </Panel>
  );
}

export function CustomerResetForm({ tenantSlug }: { tenantSlug: string }) {
  const [state, action, pending] = useActionState(requestPortalPasswordReset, { message: "" });

  return (
    <Panel className="w-full max-w-md">
      <h1 className="text-2xl font-semibold">Recuperar senha</h1>
      <form action={action} className="mt-5 space-y-4">
        <input name="tenantSlug" type="hidden" value={tenantSlug} />
        <Field label="E-mail" name="email" type="email" required />
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending} className="w-full">
          <Send size={18} />
          Enviar instrucoes
        </Button>
      </form>
    </Panel>
  );
}

export function CustomerProfileForm({
  fullName,
  phone
}: {
  fullName: string;
  phone?: string | null;
}) {
  const [state, action, pending] = useActionState(updatePortalProfile, { message: "" });

  return (
    <Panel>
      <h2 className="font-semibold">Meus dados</h2>
      <form action={action} className="mt-4 space-y-4">
        <Field label="Nome" name="fullName" required defaultValue={fullName} />
        <Field label="Telefone" name="phone" defaultValue={phone ?? ""} />
        {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
        <Button disabled={pending}>
          <Save size={18} />
          Salvar
        </Button>
      </form>
    </Panel>
  );
}
