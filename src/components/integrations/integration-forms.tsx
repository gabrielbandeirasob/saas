"use client";

import { useActionState } from "react";
import { KeyRound, Mail, PlugZap, Radio, Workflow } from "lucide-react";
import {
  createApiKey,
  createEmailAccount,
  createIntegration,
  createN8nConnection,
  createOutgoingWebhook,
  createWhatsAppAccount,
  testIntegration
} from "@/server/actions/integrations";
import { Button } from "@/components/ui/button";

type Option = { id: string; label: string };
type ActionState = { message: string };
const initialState: ActionState = { message: "" };

export function IntegrationForm({ departments }: { departments: Option[] }) {
  const [state, action, pending] = useActionState(createIntegration, initialState);
  const [testState, testAction, testing] = useActionState(testIntegration, initialState);
  return (
    <div className="space-y-3">
      <form action={action} className="space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold"><PlugZap size={16} className="text-primary" /> Nova integracao</div>
        <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="name" placeholder="Nome" />
        <div className="grid gap-2 sm:grid-cols-2">
          <select className="h-10 rounded-md border border-border px-3 text-sm" name="kind" defaultValue="email">
            <option value="email">E-mail</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="chatbot">Chatbot</option>
            <option value="webhook">Webhook</option>
            <option value="api">API</option>
            <option value="n8n">n8n</option>
          </select>
          <select className="h-10 rounded-md border border-border px-3 text-sm" name="provider" defaultValue="smtp">
            <option value="resend">Resend</option>
            <option value="sendgrid">SendGrid</option>
            <option value="amazon_ses">Amazon SES</option>
            <option value="smtp">SMTP</option>
            <option value="imap">IMAP</option>
            <option value="gmail_oauth">Gmail OAuth</option>
            <option value="microsoft_oauth">Microsoft OAuth</option>
            <option value="whatsapp_cloud">WhatsApp Cloud</option>
            <option value="evolution_api">Evolution API</option>
            <option value="custom_webhook">Webhook customizado</option>
            <option value="n8n">n8n</option>
            <option value="internal">Interno</option>
          </select>
        </div>
        <select className="h-10 w-full rounded-md border border-border px-3 text-sm" name="departmentId">
          <option value="">Sem departamento</option>
          {departments.map((department) => <option key={department.id} value={department.id}>{department.label}</option>)}
        </select>
        <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="secret" placeholder="Token ou segredo, opcional" type="password" />
        <Button disabled={pending}>Criar integracao</Button>
        {state.message ? <p className="text-xs text-muted-foreground">{state.message}</p> : null}
      </form>
      <form action={testAction} className="flex gap-2">
        <input className="h-10 min-w-0 flex-1 rounded-md border border-border px-3 text-sm" name="provider" placeholder="provider para teste" defaultValue="smtp" />
        <Button className="bg-muted text-foreground" disabled={testing}>Testar</Button>
      </form>
      {testState.message ? <p className="text-xs text-muted-foreground">{testState.message}</p> : null}
    </div>
  );
}

export function EmailAccountForm({ integrations, departments }: { integrations: Option[]; departments: Option[] }) {
  const [state, action, pending] = useActionState(createEmailAccount, initialState);
  return (
    <form action={action} className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold"><Mail size={16} className="text-primary" /> Conta de e-mail</div>
      <select className="h-10 w-full rounded-md border border-border px-3 text-sm" name="integrationId">{integrations.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="name" placeholder="Nome" />
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="emailAddress" placeholder="email@empresa.com" />
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="senderName" placeholder="Nome do remetente" />
      <select className="h-10 w-full rounded-md border border-border px-3 text-sm" name="provider" defaultValue="smtp">
        <option value="resend">Resend</option><option value="sendgrid">SendGrid</option><option value="amazon_ses">Amazon SES</option><option value="smtp">SMTP</option><option value="imap">IMAP</option><option value="gmail_oauth">Gmail OAuth</option><option value="microsoft_oauth">Microsoft OAuth</option>
      </select>
      <select className="h-10 w-full rounded-md border border-border px-3 text-sm" name="departmentId"><option value="">Departamento</option>{departments.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
      <textarea className="min-h-20 w-full rounded-md border border-border px-3 py-2 text-sm" name="signature" placeholder="Assinatura" />
      <Button disabled={pending}>Salvar e-mail</Button>
      {state.message ? <p className="text-xs text-muted-foreground">{state.message}</p> : null}
    </form>
  );
}

export function WhatsAppAccountForm({ integrations, departments }: { integrations: Option[]; departments: Option[] }) {
  const [state, action, pending] = useActionState(createWhatsAppAccount, initialState);
  return (
    <form action={action} className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold"><Radio size={16} className="text-primary" /> Numero WhatsApp</div>
      <select className="h-10 w-full rounded-md border border-border px-3 text-sm" name="integrationId">{integrations.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="name" placeholder="Nome" />
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="phoneNumber" placeholder="+5511999990000" />
      <select className="h-10 w-full rounded-md border border-border px-3 text-sm" name="provider"><option value="whatsapp_cloud">Cloud API</option><option value="evolution_api">Evolution API</option></select>
      <select className="h-10 w-full rounded-md border border-border px-3 text-sm" name="departmentId"><option value="">Departamento</option>{departments.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="externalIdentifier" placeholder="Phone number ID / instancia" />
      <label className="flex items-center gap-2 text-sm text-muted-foreground"><input name="chatbotEnabled" type="checkbox" /> Chatbot ativo</label>
      <Button disabled={pending}>Salvar numero</Button>
      {state.message ? <p className="text-xs text-muted-foreground">{state.message}</p> : null}
    </form>
  );
}

export function WebhookForm() {
  const [state, action, pending] = useActionState(createOutgoingWebhook, initialState);
  return (
    <form action={action} className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold"><Workflow size={16} className="text-primary" /> Webhook de saida</div>
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="name" placeholder="Nome" />
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="targetUrl" placeholder="https://..." />
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="eventTypes" placeholder="ticket.created,message.received" />
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="secret" placeholder="Segredo HMAC" type="password" />
      <Button disabled={pending}>Criar webhook</Button>
      {state.message ? <p className="text-xs text-muted-foreground">{state.message}</p> : null}
    </form>
  );
}

export function ApiKeyForm() {
  const [state, action, pending] = useActionState(createApiKey, initialState);
  return (
    <form action={action} className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold"><KeyRound size={16} className="text-primary" /> API key</div>
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="name" placeholder="Nome da chave" />
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="scopes" defaultValue="tickets:read,departments:read" />
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="rateLimitPerMinute" defaultValue="60" />
      <Button disabled={pending}>Criar API key</Button>
      {state.message ? <p className="break-all text-xs text-muted-foreground">{state.message}</p> : null}
    </form>
  );
}

export function N8nForm({ integrations }: { integrations: Option[] }) {
  const [state, action, pending] = useActionState(createN8nConnection, initialState);
  return (
    <form action={action} className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold"><Workflow size={16} className="text-primary" /> n8n</div>
      <select className="h-10 w-full rounded-md border border-border px-3 text-sm" name="integrationId"><option value="">Sem integracao</option>{integrations.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="name" placeholder="Nome" />
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="baseUrl" placeholder="https://n8n.exemplo.com" />
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="webhookBaseUrl" placeholder="https://n8n.exemplo.com/webhook" />
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="events" placeholder="ticket.created,sla.breached" />
      <input className="h-10 w-full rounded-md border border-border px-3 text-sm" name="secret" placeholder="API key opcional" type="password" />
      <Button disabled={pending}>Salvar n8n</Button>
      {state.message ? <p className="text-xs text-muted-foreground">{state.message}</p> : null}
    </form>
  );
}
