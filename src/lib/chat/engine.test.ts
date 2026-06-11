import { describe, expect, it } from "vitest";
import {
  buildDirectConversationKey,
  buildStoragePath,
  dedupeRealtimeEvents,
  extractMentions,
  getUnreadCount,
  sanitizeMessageContent,
  validateAttachment
} from "./engine";

describe("chat engine", () => {
  it("creates stable direct conversation keys", () => {
    expect(buildDirectConversationKey("user-b", "user-a")).toBe("user-a:user-b");
    expect(buildDirectConversationKey("user-a", "user-b")).toBe("user-a:user-b");
  });

  it("sanitizes html and extracts mentions without duplicates", () => {
    const content = sanitizeMessageContent("<script>alert(1)</script> Ola @Maria @todos @maria");
    expect(content).toBe("Ola @Maria @todos @maria");
    expect(extractMentions(content)).toEqual([
      { type: "user", token: "@maria" },
      { type: "all", token: "@todos" }
    ]);
  });

  it("rejects malicious attachments and path traversal", () => {
    expect(validateAttachment({ fileName: "../payload.exe", mimeType: "application/pdf", sizeBytes: 100 })).toEqual({
      valid: false,
      message: "Nome de arquivo invalido."
    });
    expect(validateAttachment({ fileName: "contrato.pdf", mimeType: "application/pdf", sizeBytes: 100 }).valid).toBe(true);
    expect(() =>
      buildStoragePath({
        tenantId: "tenant",
        conversationId: "conversation",
        attachmentId: "attachment",
        fileName: "../evil.pdf"
      })
    ).toThrow("Invalid storage path");
  });

  it("deduplicates realtime events and counts unread messages efficiently", () => {
    expect(
      dedupeRealtimeEvents([
        { id: "1", conversationId: "a", createdAt: "2026-06-10T10:00:00.000Z" },
        { id: "1", conversationId: "a", createdAt: "2026-06-10T10:00:00.000Z" },
        { id: "1", conversationId: "b", createdAt: "2026-06-10T10:00:00.000Z" }
      ])
    ).toHaveLength(2);
    expect(
      getUnreadCount(
        new Date("2026-06-10T10:00:00.000Z"),
        [
          { createdAt: new Date("2026-06-10T09:00:00.000Z"), authorId: "other" },
          { createdAt: new Date("2026-06-10T11:00:00.000Z"), authorId: "me" },
          { createdAt: new Date("2026-06-10T12:00:00.000Z"), authorId: "other" }
        ],
        "me"
      )
    ).toBe(1);
  });
});
