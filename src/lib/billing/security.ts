import { createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto";

const blockedHosts = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1"]);
const blockedSuffixes = [".local", ".internal", ".localhost"];

export function makeBillingIdempotencyKey(...parts: Array<string | null | undefined>) {
  return createHash("sha256").update(parts.filter(Boolean).join(":")).digest("hex");
}

export function makeInvoiceNumber(prefix = "ATD") {
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, "0")}${String(now.getUTCDate()).padStart(2, "0")}`;
  return `${prefix}-${stamp}-${randomBytes(4).toString("hex").toUpperCase()}`;
}

export function hashBillingPayload(payload: unknown) {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export function signBillingPayload(payload: string, secret: string, timestamp: string) {
  return createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
}

export function verifyBillingSignature(payload: string, secret: string, signature: string, timestamp: string) {
  const timestampMs = Number(timestamp) * 1000;
  if (!Number.isFinite(timestampMs)) return false;
  if (Math.abs(Date.now() - timestampMs) > 5 * 60 * 1000) return false;
  const expected = Buffer.from(signBillingPayload(payload, secret, timestamp));
  const received = Buffer.from(signature);
  return expected.length === received.length && timingSafeEqual(expected, received);
}

export function maskBillingPayload(value: unknown) {
  return JSON.parse(
    JSON.stringify(value, (key, fieldValue) => {
      if (/token|secret|password|authorization|card|cvv|document/i.test(key)) return "[masked]";
      if (typeof fieldValue === "string" && fieldValue.length > 500) return `${fieldValue.slice(0, 500)}...`;
      return fieldValue;
    })
  ) as unknown;
}

export function validateCheckoutUrl(rawUrl: string) {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return { valid: false as const, message: "URL invalida." };
  }

  if (url.protocol !== "https:" && !isLocalDevelopment(url)) {
    return { valid: false as const, message: "Use HTTPS para URLs de checkout." };
  }
  const host = url.hostname.toLowerCase();
  if (!isLocalDevelopment(url) && (blockedHosts.has(host) || blockedSuffixes.some((suffix) => host.endsWith(suffix)))) {
    return { valid: false as const, message: "Host bloqueado por seguranca." };
  }
  return { valid: true as const, normalizedUrl: url.toString() };
}

function isLocalDevelopment(url: URL) {
  return process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1"].includes(url.hostname);
}
