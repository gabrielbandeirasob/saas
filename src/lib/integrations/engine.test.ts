import { describe, expect, it } from "vitest";
import {
  buildIntegrationIdempotencyKey,
  detectEmailAutomation,
  findTicketReference,
  isWithinWhatsAppCustomerCareWindow,
  nextRetryAt,
  normalizePhoneNumber,
  shouldTransferChatbotToHuman
} from "./engine";

describe("integrations engine", () => {
  it("builds stable idempotency keys and detects ticket references", () => {
    const payload = { id: "msg-1", body: "Oi" };
    expect(
      buildIntegrationIdempotencyKey({ tenantId: "t1", source: "email", externalId: "msg-1", payload })
    ).toBe(buildIntegrationIdempotencyKey({ tenantId: "t1", source: "email", externalId: "msg-1", payload }));
    expect(findTicketReference({ subject: "Re: ATD-20260610-ABC", body: null })).toBe("ATD-20260610-ABC");
  });

  it("detects auto replies and bounce messages", () => {
    expect(detectEmailAutomation({ headers: { "Auto-Submitted": "auto-replied" }, subject: "Resposta", from: "a@b.com" })).toBe(true);
    expect(detectEmailAutomation({ headers: {}, subject: "Delivery failure", from: "mailer-daemon@example.com" })).toBe(true);
    expect(detectEmailAutomation({ headers: {}, subject: "Pedido", from: "cliente@example.com" })).toBe(false);
  });

  it("normalizes phones, checks whatsapp window and retry backoff", () => {
    expect(normalizePhoneNumber("(11) 99999-0000")).toBe("+5511999990000");
    expect(isWithinWhatsAppCustomerCareWindow(new Date("2026-06-10T10:00:00.000Z"), new Date("2026-06-11T09:59:00.000Z"))).toBe(true);
    expect(isWithinWhatsAppCustomerCareWindow(new Date("2026-06-10T10:00:00.000Z"), new Date("2026-06-11T10:01:00.000Z"))).toBe(false);
    expect(nextRetryAt(3, new Date("2026-06-10T10:00:00.000Z")).toISOString()).toBe("2026-06-10T10:08:00.000Z");
  });

  it("transfers chatbot to human on explicit handoff or repeated fallback", () => {
    expect(shouldTransferChatbotToHuman({ attempts: 0, explicitHandoff: true })).toBe(true);
    expect(shouldTransferChatbotToHuman({ attempts: 3, explicitHandoff: false })).toBe(true);
    expect(shouldTransferChatbotToHuman({ attempts: 1, explicitHandoff: false, confidence: 0.8 })).toBe(false);
  });
});
