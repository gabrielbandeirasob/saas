"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Label, Select, Textarea } from "@/components/ui/field";
import { cancelSubscription, createTenantDomain, startCheckout } from "@/server/actions/billing";

const initialState = { message: "" };

export function CheckoutForm({ planId }: { planId: string }) {
  const [state, action, pending] = useActionState(startCheckout, initialState);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="planId" value={planId} />
      <Field>
        <Label htmlFor={`cycle-${planId}`}>Ciclo</Label>
        <Select id={`cycle-${planId}`} name="cycle" defaultValue="monthly">
          <option value="monthly">Mensal</option>
          <option value="yearly">Anual</option>
        </Select>
      </Field>
      <Field>
        <Label htmlFor={`coupon-${planId}`}>Cupom</Label>
        <Input id={`coupon-${planId}`} name="couponCode" placeholder="Opcional" />
      </Field>
      <label className="flex items-start gap-2 text-xs text-muted-foreground">
        <input className="mt-1" type="checkbox" name="acceptedTerms" />
        <span>Aceito os termos, politica de privacidade e autorizo o calculo final no servidor.</span>
      </label>
      {state.message ? <p className="text-sm text-red-600">{state.message}</p> : null}
      <Button className="w-full" disabled={pending}>{pending ? "Iniciando..." : "Contratar"}</Button>
    </form>
  );
}

export function CancelSubscriptionForm() {
  const [state, action, pending] = useActionState(cancelSubscription, initialState);
  return (
    <form action={action} className="space-y-3">
      <Field>
        <Label htmlFor="reason">Motivo</Label>
        <Textarea id="reason" name="reason" placeholder="Opcional" />
      </Field>
      {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
      <Button className="bg-red-600 hover:bg-red-700" disabled={pending}>{pending ? "Agendando..." : "Cancelar no fim do periodo"}</Button>
    </form>
  );
}

export function DomainForm() {
  const [state, action, pending] = useActionState(createTenantDomain, initialState);
  return (
    <form action={action} className="grid gap-4 md:grid-cols-[1fr_180px_auto]">
      <Field>
        <Label htmlFor="domain">Dominio</Label>
        <Input id="domain" name="domain" placeholder="portal.suaempresa.com.br" />
      </Field>
      <Field>
        <Label htmlFor="domainType">Uso</Label>
        <Select id="domainType" name="domainType" defaultValue="portal">
          <option value="portal">Portal</option>
          <option value="ombudsman">Ouvidoria</option>
          <option value="login">Login</option>
          <option value="app">App</option>
        </Select>
      </Field>
      <div className="flex items-end">
        <Button disabled={pending}>{pending ? "Salvando..." : "Adicionar"}</Button>
      </div>
      {state.message ? <p className="md:col-span-3 text-sm text-muted-foreground">{state.message}</p> : null}
    </form>
  );
}
