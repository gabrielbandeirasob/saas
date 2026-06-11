import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "atende-portal-session";
const MAX_AGE = 60 * 60 * 8;

type PortalSession = {
  tenantId: string;
  tenantSlug: string;
  customerId: string;
  email: string;
};

function getSecret() {
  return (
    process.env.APP_SECRET ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
    "local-dev-secret"
  );
}

function sign(payload: string) {
  return createHmac("sha256", getSecret()).update(payload).digest("hex");
}

export function encodePortalSession(session: PortalSession) {
  const payload = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decodePortalSession(value?: string): PortalSession | null {
  if (!value) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;
  const expected = sign(payload);
  const a = Buffer.from(signature);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;

  try {
    return JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as PortalSession;
  } catch {
    return null;
  }
}

export async function getPortalSession(tenantSlug?: string) {
  const cookieStore = await cookies();
  const session = decodePortalSession(cookieStore.get(COOKIE_NAME)?.value);
  if (!session) return null;
  if (tenantSlug && session.tenantSlug !== tenantSlug) return null;
  return session;
}

export async function setPortalSession(session: PortalSession) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, encodePortalSession(session), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE
  });
}

export async function clearPortalSession() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}
