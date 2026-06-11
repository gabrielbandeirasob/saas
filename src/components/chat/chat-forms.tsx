"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Archive, Bell, Hash, MessageSquarePlus, Paperclip, Pin, Send, Smile, Ticket } from "lucide-react";
import {
  archiveConversation,
  createInternalConversation,
  forwardTicketFromChat,
  markConversationRead,
  pinInternalMessage,
  sendInternalMessage,
  shareTicketInChat,
  toggleMessageReaction,
  updateNotificationPreferences,
  uploadInternalAttachment
} from "@/server/actions/chat";
import { Button } from "@/components/ui/button";

type Option = { id: string; label: string };
type ActionState = { message: string };

const initialState: ActionState = { message: "" };

export function NewConversationForm({
  profiles,
  departments
}: {
  profiles: Option[];
  departments: Option[];
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(createInternalConversation, initialState);
  const [type, setType] = useState("direct");

  return (
    <form
      action={async (formData) => {
        await action(formData);
        router.refresh();
      }}
      className="space-y-3"
    >
      <div className="flex items-center gap-2">
        <MessageSquarePlus size={18} className="text-primary" />
        <h2 className="text-sm font-semibold">Nova conversa</h2>
      </div>
      <select
        className="h-10 w-full rounded-md border border-border px-3 text-sm"
        name="type"
        value={type}
        onChange={(event) => setType(event.target.value)}
      >
        <option value="direct">Individual</option>
        <option value="private_group">Grupo privado</option>
        <option value="public_channel">Canal publico</option>
        <option value="private_channel">Canal privado</option>
        <option value="department_channel">Canal de departamento</option>
        <option value="temporary_channel">Temporario</option>
      </select>
      {type === "direct" ? (
        <select className="h-10 w-full rounded-md border border-border px-3 text-sm" name="targetProfileId">
          <option value="">Colaborador</option>
          {profiles.map((profile) => (
            <option key={profile.id} value={profile.id}>
              {profile.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          className="h-10 w-full rounded-md border border-border px-3 text-sm outline-none focus:border-primary"
          name="name"
          placeholder="Nome"
        />
      )}
      {type === "department_channel" ? (
        <>
          <select className="h-10 w-full rounded-md border border-border px-3 text-sm" name="departmentId">
            <option value="">Departamento</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.label}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input name="autoJoinDepartment" type="checkbox" />
            Entrada automatica por departamento
          </label>
        </>
      ) : null}
      <textarea
        className="min-h-20 w-full rounded-md border border-border px-3 py-2 text-sm outline-none focus:border-primary"
        name="description"
        placeholder="Descricao"
      />
      <label className="flex items-center gap-2 text-sm text-muted-foreground">
        <input name="isReadonly" type="checkbox" />
        Somente leitura
      </label>
      <Button className="w-full" disabled={pending}>
        <Hash size={16} />
        Criar
      </Button>
      {state.message ? <p className="rounded-md bg-muted px-3 py-2 text-xs text-foreground">{state.message}</p> : null}
    </form>
  );
}

export function MessageComposer({
  conversationId,
  replyToMessageId,
  threadId
}: {
  conversationId: string | null;
  replyToMessageId?: string;
  threadId?: string;
}) {
  const [state, action, pending] = useActionState(sendInternalMessage, initialState);
  const formRef = useRef<HTMLFormElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [clientNonce, setClientNonce] = useState(() => crypto.randomUUID());

  if (!conversationId) {
    return (
      <div className="rounded-md border border-dashed border-border p-4 text-sm text-muted-foreground">
        Selecione uma conversa para enviar mensagem.
      </div>
    );
  }

  return (
    <form
      ref={formRef}
      action={async (formData) => {
        await action(formData);
        textareaRef.current!.value = "";
        setClientNonce(crypto.randomUUID());
      }}
      className="rounded-md border border-border bg-white p-3"
    >
      <input name="conversationId" type="hidden" value={conversationId} />
      <input name="clientNonce" type="hidden" value={clientNonce} />
      {replyToMessageId ? <input name="replyToMessageId" type="hidden" value={replyToMessageId} /> : null}
      {threadId ? <input name="threadId" type="hidden" value={threadId} /> : null}
      <textarea
        ref={textareaRef}
        className="min-h-20 w-full resize-none rounded-md border border-border px-3 py-2 text-sm outline-none focus:border-primary"
        name="content"
        placeholder="Mensagem"
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            formRef.current?.requestSubmit();
          }
        }}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className={state.message ? "rounded-md bg-muted px-3 py-2 text-xs text-foreground" : "text-xs text-muted-foreground"}>
          {state.message || "Enter envia, Shift + Enter quebra linha."}
        </p>
        <Button disabled={pending}>
          <Send size={16} />
          Enviar
        </Button>
      </div>
    </form>
  );
}

export function MessageQuickActions({
  conversationId,
  messageId
}: {
  conversationId: string;
  messageId: string;
}) {
  const [reactionState, reactionAction, reacting] = useActionState(toggleMessageReaction, initialState);
  const [pinState, pinAction, pinning] = useActionState(pinInternalMessage, initialState);

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      <form action={reactionAction}>
        <input name="messageId" type="hidden" value={messageId} />
        <input name="emoji" type="hidden" value="like" />
        <button className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1" disabled={reacting} type="submit">
          <Smile size={14} />
          Reagir
        </button>
      </form>
      <form action={pinAction}>
        <input name="conversationId" type="hidden" value={conversationId} />
        <input name="messageId" type="hidden" value={messageId} />
        <button className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1" disabled={pinning} type="submit">
          <Pin size={14} />
          Fixar
        </button>
      </form>
      {reactionState.message || pinState.message ? <span>{reactionState.message || pinState.message}</span> : null}
    </div>
  );
}

export function ConversationActions({ conversationId }: { conversationId: string | null }) {
  const [archiveState, archiveAction, archiving] = useActionState(archiveConversation, initialState);
  const [, startTransition] = useTransition();

  if (!conversationId) return null;

  return (
    <div className="flex flex-wrap gap-2">
      <form action={archiveAction}>
        <input name="conversationId" type="hidden" value={conversationId} />
        <Button className="h-9 bg-muted text-foreground" disabled={archiving}>
          <Archive size={16} />
          Arquivar
        </Button>
      </form>
      <form
        action={(formData) => {
          startTransition(() => {
            void markConversationRead(formData);
          });
        }}
      >
        <input name="conversationId" type="hidden" value={conversationId} />
        <Button className="h-9 bg-muted text-foreground">Marcar lida</Button>
      </form>
      {archiveState.message ? <p className="w-full text-xs text-muted-foreground">{archiveState.message}</p> : null}
    </div>
  );
}

export function TicketChatForms({
  conversationId,
  tickets,
  profiles,
  departments
}: {
  conversationId: string | null;
  tickets: Option[];
  profiles: Option[];
  departments: Option[];
}) {
  const [shareState, shareAction, sharing] = useActionState(shareTicketInChat, initialState);
  const [forwardState, forwardAction, forwarding] = useActionState(forwardTicketFromChat, initialState);

  if (!conversationId) return null;

  return (
    <div className="space-y-4">
      <form action={shareAction} className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <Ticket size={16} className="text-primary" />
          Compartilhar ticket
        </div>
        <input name="conversationId" type="hidden" value={conversationId} />
        <input name="clientNonce" type="hidden" value={crypto.randomUUID()} />
        <select className="h-10 w-full rounded-md border border-border px-3 text-sm" name="ticketId">
          <option value="">Ticket</option>
          {tickets.map((ticket) => (
            <option key={ticket.id} value={ticket.id}>
              {ticket.label}
            </option>
          ))}
        </select>
        <textarea className="min-h-16 w-full rounded-md border border-border px-3 py-2 text-sm" name="comment" placeholder="Comentario" />
        <Button className="w-full" disabled={sharing}>Compartilhar</Button>
        {shareState.message ? <p className="text-xs text-muted-foreground">{shareState.message}</p> : null}
      </form>

      <form action={forwardAction} className="space-y-2">
        <p className="text-sm font-semibold">Encaminhar ticket</p>
        <input name="conversationId" type="hidden" value={conversationId} />
        <input name="clientNonce" type="hidden" value={crypto.randomUUID()} />
        <select className="h-10 w-full rounded-md border border-border px-3 text-sm" name="ticketId">
          <option value="">Ticket</option>
          {tickets.map((ticket) => (
            <option key={ticket.id} value={ticket.id}>
              {ticket.label}
            </option>
          ))}
        </select>
        <select className="h-10 w-full rounded-md border border-border px-3 text-sm" name="assigneeId">
          <option value="">Responsavel</option>
          {profiles.map((profile) => (
            <option key={profile.id} value={profile.id}>
              {profile.label}
            </option>
          ))}
        </select>
        <select className="h-10 w-full rounded-md border border-border px-3 text-sm" name="departmentId">
          <option value="">Departamento</option>
          {departments.map((department) => (
            <option key={department.id} value={department.id}>
              {department.label}
            </option>
          ))}
        </select>
        <textarea className="min-h-16 w-full rounded-md border border-border px-3 py-2 text-sm" name="comment" placeholder="Comentario interno" />
        <Button className="w-full" disabled={forwarding}>Encaminhar</Button>
        {forwardState.message ? <p className="text-xs text-muted-foreground">{forwardState.message}</p> : null}
      </form>
    </div>
  );
}

export function AttachmentUploadForm({ conversationId }: { conversationId: string | null }) {
  const [state, action, pending] = useActionState(uploadInternalAttachment, initialState);
  const [clientNonce, setClientNonce] = useState(() => crypto.randomUUID());

  if (!conversationId) return null;

  return (
    <form
      action={async (formData) => {
        await action(formData);
        setClientNonce(crypto.randomUUID());
      }}
      className="space-y-2"
    >
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Paperclip size={16} className="text-primary" />
        Anexo privado
      </div>
      <input name="conversationId" type="hidden" value={conversationId} />
      <input name="clientNonce" type="hidden" value={clientNonce} />
      <input
        accept="image/png,image/jpeg,image/webp,application/pdf,text/plain,audio/mpeg,audio/webm,video/mp4"
        className="block w-full rounded-md border border-border text-sm file:mr-3 file:h-9 file:border-0 file:bg-muted file:px-3 file:text-sm"
        name="file"
        type="file"
      />
      <textarea className="min-h-16 w-full rounded-md border border-border px-3 py-2 text-sm" name="caption" placeholder="Legenda" />
      <Button className="w-full" disabled={pending}>Enviar anexo</Button>
      {state.message ? <p className="text-xs text-muted-foreground">{state.message}</p> : null}
    </form>
  );
}

export function NotificationPreferencesForm({
  preferences
}: {
  preferences?: {
    direct_messages?: boolean;
    mentions?: boolean;
    threads?: boolean;
    reactions?: boolean;
    channels?: boolean;
    tickets?: boolean;
    announcements?: boolean;
    sound_enabled?: boolean;
    desktop_enabled?: boolean;
    do_not_disturb?: boolean;
    digest_frequency?: string;
  } | null;
}) {
  const [state, action, pending] = useActionState(updateNotificationPreferences, initialState);
  const options = [
    ["directMessages", "Mensagens diretas", preferences?.direct_messages ?? true],
    ["mentions", "Mencoes", preferences?.mentions ?? true],
    ["threads", "Threads", preferences?.threads ?? true],
    ["reactions", "Reacoes", preferences?.reactions ?? true],
    ["channels", "Canais", preferences?.channels ?? true],
    ["tickets", "Tickets", preferences?.tickets ?? true],
    ["announcements", "Avisos", preferences?.announcements ?? true],
    ["soundEnabled", "Som", preferences?.sound_enabled ?? true],
    ["desktopEnabled", "Desktop", preferences?.desktop_enabled ?? false],
    ["doNotDisturb", "Nao perturbe", preferences?.do_not_disturb ?? false]
  ] as const;

  return (
    <form action={action} className="space-y-3">
      <div className="flex items-center gap-2 text-sm font-semibold">
        <Bell size={16} className="text-primary" />
        Preferencias
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
        {options.map(([name, label, defaultChecked]) => (
          <label className="flex items-center gap-2 text-sm text-muted-foreground" key={name}>
            <input defaultChecked={defaultChecked} name={name} type="checkbox" />
            {label}
          </label>
        ))}
      </div>
      <select
        className="h-10 w-full rounded-md border border-border px-3 text-sm"
        defaultValue={preferences?.digest_frequency ?? "daily"}
        name="digestFrequency"
      >
        <option value="daily">Resumo diario</option>
        <option value="weekly">Resumo semanal</option>
        <option value="never">Sem resumo</option>
      </select>
      <Button className="w-full" disabled={pending}>Salvar preferencias</Button>
      {state.message ? <p className="text-xs text-muted-foreground">{state.message}</p> : null}
    </form>
  );
}
