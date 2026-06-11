import { createCipheriv, createDecipheriv, createHmac, createHash, randomBytes, timingSafeEqual } from "node:crypto";

const blockedHosts = new Set(["localhost", "127.0.0.1", "0.0.0.0", "::1"]);
const blockedHostSuffixes = [".local", ".internal", ".localhost"];

export function generateApiKey() {
  const raw = `ats_${randomBytes(32).toString("base64url")}`;
  return {
    raw,
    prefix: raw.slice(0, 12),
    hash: hashApiKey(raw)
  };
}

export function hashApiKey(raw: string) {
  return createHash("sha256").update(raw).digest("hex");
}

export function hashPayload(payload: unknown) {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex");
}

export function signWebhook(payload: string, secret: string, timestamp: string) {
  return createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
}

export function verifyWebhookSignature({
  payload,
  secret,
  signature,
  timestamp,
  toleranceSeconds = 300
}: {
  payload: string;
  secret: string;
  signature: string;
  timestamp: string;
  toleranceSeconds?: number;
}) {
  const timestampMs = Number(timestamp) * 1000;
  if (!Number.isFinite(timestampMs)) return false;
  if (Math.abs(Date.now() - timestampMs) > toleranceSeconds * 1000) return false;
  return safeEqual(signWebhook(payload, secret, timestamp), signature);
}

export function encryptSecret(secret: string, masterKey = process.env.INTEGRATIONS_MASTER_KEY ?? "") {
  const key = deriveKey(masterKey);
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64url")}:${tag.toString("base64url")}:${ciphertext.toString("base64url")}`;
}

export function decryptSecret(value: string, masterKey = process.env.INTEGRATIONS_MASTER_KEY ?? "") {
  const [, ivRaw, tagRaw, ciphertextRaw] = value.split(":");
  if (!ivRaw || !tagRaw || !ciphertextRaw) throw new Error("Invalid secret payload");
  const decipher = createDecipheriv("aes-256-gcm", deriveKey(masterKey), Buffer.from(ivRaw, "base64url"));
  decipher.setAuthTag(Buffer.from(tagRaw, "base64url"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextRaw, "base64url")),
    decipher.final()
  ]).toString("utf8");
}

export function maskSecret(secret: string) {
  if (secret.length <= 8) return "********";
  return `${secret.slice(0, 4)}...${secret.slice(-4)}`;
}

export function maskPayload(value: unknown) {
  return JSON.parse(
    JSON.stringify(value, (key, fieldValue) => {
      if (/token|secret|password|key|authorization/i.test(key)) return "[masked]";
      if (typeof fieldValue === "string" && fieldValue.length > 400) return `${fieldValue.slice(0, 400)}...`;
      return fieldValue;
    })
  ) as unknown;
}

export function validateExternalUrl(rawUrl: string) {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    return { valid: false as const, message: "URL invalida." };
  }

  if (url.protocol !== "https:") return { valid: false as const, message: "Use HTTPS." };
  const host = url.hostname.toLowerCase();
  if (blockedHosts.has(host) || blockedHostSuffixes.some((suffix) => host.endsWith(suffix))) {
    return { valid: false as const, message: "Host bloqueado por seguranca." };
  }
  if (isPrivateIp(host)) return { valid: false as const, message: "IP privado bloqueado por SSRF." };
  return { valid: true as const, normalizedUrl: url.toString() };
}

function deriveKey(masterKey: string) {
  return createHash("sha256").update(masterKey || "development-only-integrations-key").digest();
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  if (leftBuffer.length !== rightBuffer.length) return false;
  return timingSafeEqual(leftBuffer, rightBuffer);
}

function isPrivateIp(host: string) {
  const match = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!match) return false;
  const [a, b] = match.slice(1).map(Number);
  return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254);
}
