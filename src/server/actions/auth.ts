"use server";

import { redirect } from "next/navigation";
import { clearDemoSessionCookie, hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

export async function logout() {
  if (await hasDemoSession()) {
    await clearDemoSessionCookie();
    redirect("/login");
  }

  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
