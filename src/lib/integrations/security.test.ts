import { describe, expect, it } from "vitest";
import {
  decryptSecret,
  encryptSecret,
  generateApiKey,
  hashApiKey,
  maskPayload,
  signWebhook,
  validateExternalUrl,
  verifyWebhookSignature
} from "./security";

describe("integrations security", () => {
  it("hashes api keys and encrypts secrets without returning plaintext", () => {
    const key = generateApiKey();
    expect(key.raw).toMatch(/^ats_/);
    expect(key.hash).toBe(hashApiKey(key.raw));
    expect(key.hash).not.toContain(key.raw);

    const encrypted = encryptSecret("super-secret", "master");
    expect(encrypted).not.toContain("super-secret");
    expect(decryptSecret(encrypted, "master")).toBe("super-secret");
  });

  it("signs webhooks and rejects stale or invalid signatures", () => {
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const signature = signWebhook('{"ok":true}', "secret", timestamp);
    expect(verifyWebhookSignature({ payload: '{"ok":true}', secret: "secret", signature, timestamp })).toBe(true);
    expect(verifyWebhookSignature({ payload: '{"ok":false}', secret: "secret", signature, timestamp })).toBe(false);
    expect(verifyWebhookSignature({ payload: "{}", secret: "secret", signature, timestamp: "1" })).toBe(false);
  });

  it("blocks SSRF targets and masks sensitive payload fields", () => {
    expect(validateExternalUrl("http://example.com").valid).toBe(false);
    expect(validateExternalUrl("https://localhost/hook").valid).toBe(false);
    expect(validateExternalUrl("https://192.168.0.1/hook").valid).toBe(false);
    expect(validateExternalUrl("https://example.com/hook").valid).toBe(true);
    expect(maskPayload({ token: "abc", nested: { password: "123", value: "ok" } })).toEqual({
      token: "[masked]",
      nested: { password: "[masked]", value: "ok" }
    });
  });
});
