import { redirect } from "next/navigation";
import { demoSession, hasDemoSession } from "@/lib/demo/auth";
import type { Permission } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";

export type AppSession = {
  userId: string;
  email: string | null;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  profileId: string;
  fullName: string | null;
};

export async function requireAppSession(): Promise<AppSession> {
  if (await hasDemoSession()) {
    return demoSession;
  }

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, full_name, tenant_id, tenants(id, name, slug, status)")
    .eq("id", user.id)
    .single();

  const tenant = Array.isArray(profile?.tenants) ? profile.tenants[0] : profile?.tenants;

  if (error || !profile || !tenant || tenant.status !== "active") {
    redirect("/login");
  }

  return {
    userId: user.id,
    email: user.email ?? null,
    tenantId: profile.tenant_id,
    tenantName: tenant.name,
    tenantSlug: tenant.slug,
    profileId: profile.id,
    fullName: profile.full_name
  };
}

export async function requirePermission(permission: Permission) {
  if (await hasDemoSession()) {
    return;
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("has_permission", {
    permission_code: permission
  });

  if (error || data !== true) {
    redirect("/app/dashboard");
  }
}
