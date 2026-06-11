import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import type { AppSession } from "@/lib/auth/session";

const DEMO_COOKIE = "atende-demo-session";
const DEMO_COOKIE_VALUE = "local-demo";

export const demoCredentials = {
  email: "admin@demo.local",
  password: "DevOnly!12345"
};

export const demoSession: AppSession = {
  userId: "demo-user",
  email: demoCredentials.email,
  tenantId: "demo-tenant",
  tenantName: "Empresa Demo",
  tenantSlug: "empresa-demo",
  profileId: "demo-profile",
  fullName: "Admin Demo"
};

export function isDemoAuthEnabled() {
  return (
    process.env.NODE_ENV !== "production" &&
    process.env.APP_ENV === "development" &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY === "replace-with-local-anon-key"
  );
}

export async function hasDemoSession() {
  if (!isDemoAuthEnabled()) {
    return false;
  }

  const cookieStore = await cookies();
  return cookieStore.get(DEMO_COOKIE)?.value === DEMO_COOKIE_VALUE;
}

export function requestHasDemoSession(request: NextRequest) {
  return (
    isDemoAuthEnabled() &&
    request.cookies.get(DEMO_COOKIE)?.value === DEMO_COOKIE_VALUE
  );
}

export async function setDemoSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.set(DEMO_COOKIE, DEMO_COOKIE_VALUE, {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    path: "/",
    maxAge: 60 * 60 * 8
  });
}

export async function clearDemoSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(DEMO_COOKIE);
}
