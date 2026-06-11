"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Label, Select, Textarea } from "@/components/ui/field";
import { createPlan, startImpersonation, updateTenantStatus } from "@/server/actions/saas-admin";

const initialState = { message: "" };

export function TenantStatusForm({ tenantId }: { tenantId: string }) {
  const [state, action, pending] = useActionState(updateTenantStatus, initialState);
  return (
    <form action={action} className="grid gap-3 md:grid-cols-[180px_1fr_auto]">
      <input type="hidden" name="tenantId" value={tenantId} />
      <Field>
        <Label htmlFor={`status-${tenantId}`}>Status</Label>
        <Select id={`status-${tenantId}`} name="status" defaultValue="active">
          <option value="setup">Em configuracao</option>
          <option value="trial">Trial</option>
          <option value="active">Ativo</option>
          <option value="past_due">Em atraso</option>
          <option value="restricted">Restrito</option>
          <option value="suspended">Suspenso</option>
          <option value="cancelled">Cancelado</option>
          <option value="ended">Encerrado</option>
        </Select>
      </Field>
      <Field>
        <Label htmlFor={`note-${tenantId}`}>Nota interna</Label>
        <Input id={`note-${tenantId}`} name="note" />
      </Field>
      <div className="flex items-end">
        <Button disabled={pending}>{pending ? "Salvando..." : "Atualizar"}</Button>
      </div>
      {state.message ? <p className="md:col-span-3 text-sm text-muted-foreground">{state.message}</p> : null}
    </form>
  );
}

export function PlanForm() {
  const [state, action, pending] = useActionState(createPlan, initialState);
  return (
    <form action={action} className="grid gap-4 md:grid-cols-2">
      <Field>
        <Label htmlFor="name">Nome</Label>
        <Input id="name" name="name" />
      </Field>
      <Field>
        <Label htmlFor="slug">Slug</Label>
        <Input id="slug" name="slug" />
      </Field>
      <Field>
        <Label htmlFor="monthlyPrice">Preco mensal em centavos</Label>
        <Input id="monthlyPrice" name="monthlyPrice" type="number" min={0} />
      </Field>
      <Field>
        <Label htmlFor="yearlyPrice">Preco anual em centavos</Label>
        <Input id="yearlyPrice" name="yearlyPrice" type="number" min={0} />
      </Field>
      <Field>
        <Label htmlFor="maxUsers">Limite de usuarios</Label>
        <Input id="maxUsers" name="maxUsers" type="number" min={1} />
      </Field>
      <Field>
        <Label htmlFor="maxTicketsMonth">Tickets por mes</Label>
        <Input id="maxTicketsMonth" name="maxTicketsMonth" type="number" min={0} />
      </Field>
      {state.message ? <p className="md:col-span-2 text-sm text-muted-foreground">{state.message}</p> : null}
      <div className="md:col-span-2">
        <Button disabled={pending}>{pending ? "Criando..." : "Criar plano"}</Button>
      </div>
    </form>
  );
}

export function ImpersonationForm({ tenantId }: { tenantId: string }) {
  const [state, action, pending] = useActionState(startImpersonation, initialState);
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="tenantId" value={tenantId} />
      <Field>
        <Label htmlFor={`target-${tenantId}`}>Usuario alvo</Label>
        <Input id={`target-${tenantId}`} name="targetUserId" placeholder="UUID opcional" />
      </Field>
      <Field>
        <Label htmlFor={`reason-${tenantId}`}>Motivo</Label>
        <Textarea id={`reason-${tenantId}`} name="reason" />
      </Field>
      {state.message ? <p className="text-sm text-muted-foreground">{state.message}</p> : null}
      <Button disabled={pending}>{pending ? "Registrando..." : "Registrar impersonacao"}</Button>
    </form>
  );
}
