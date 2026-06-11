"use server";

import { demoCredentials, isDemoAuthEnabled, setDemoSessionCookie } from "@/lib/demo/auth";

type DemoLoginInput = {
  email: string;
  password: string;
};

export async function signInDemo(input: DemoLoginInput) {
  if (!isDemoAuthEnabled()) {
    return { ok: false };
  }

  if (input.email !== demoCredentials.email || input.password !== demoCredentials.password) {
    return { ok: false };
  }

  await setDemoSessionCookie();
  return { ok: true };
}
