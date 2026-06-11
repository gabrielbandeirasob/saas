export type ConversationType =
  | "direct"
  | "private_group"
  | "department_channel"
  | "public_channel"
  | "private_channel"
  | "temporary_channel"
  | "ticket"
  | "project";

export type MessageDeliveryStatus =
  | "sending"
  | "sent"
  | "delivered"
  | "read"
  | "failed"
  | "retrying"
  | "cancelled";

export type Mention =
  | { type: "user"; token: string }
  | { type: "all"; token: "@todos" }
  | { type: "department"; token: string }
  | { type: "managers"; token: "@gestores" };

export type AttachmentCandidate = {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
};

export type RealtimeEvent = {
  id: string;
  conversationId: string;
  createdAt: string;
};
