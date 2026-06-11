"use client";

import { useEffect, useRef, useState } from "react";
import { Wifi, WifiOff } from "lucide-react";
import { createClient } from "@/lib/supabase/browser";

export function ChatRealtimeStatus({
  tenantId,
  conversationId
}: {
  tenantId: string;
  conversationId: string | null;
}) {
  const [status, setStatus] = useState<"idle" | "connected" | "disconnected">("idle");
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);

  useEffect(() => {
    if (!conversationId) {
      setStatus("idle");
      return;
    }

    const supabase = createClient();
    const channelName = `tenant:${tenantId}:conversation:${conversationId}`;
    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "internal_messages",
          filter: `conversation_id=eq.${conversationId}`
        },
        () => {
          window.dispatchEvent(new CustomEvent("chat:message-change", { detail: { conversationId } }));
        }
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "internal_message_reactions",
          filter: `tenant_id=eq.${tenantId}`
        },
        () => {
          window.dispatchEvent(new CustomEvent("chat:reaction-change", { detail: { conversationId } }));
        }
      )
      .subscribe((nextStatus) => {
        setStatus(nextStatus === "SUBSCRIBED" ? "connected" : "disconnected");
      });

    channelRef.current = channel;

    return () => {
      void supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [conversationId, tenantId]);

  if (!conversationId) return null;

  return (
    <span className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-xs text-muted-foreground">
      {status === "connected" ? <Wifi size={14} /> : <WifiOff size={14} />}
      {status === "connected" ? "Tempo real ativo" : "Reconectando"}
    </span>
  );
}
