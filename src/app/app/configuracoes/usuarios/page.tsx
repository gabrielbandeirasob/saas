import { InviteUserForm } from "@/components/settings/invite-user-form";
import { Panel } from "@/components/ui/panel";
import { demoDepartments, demoProfiles, demoRoles } from "@/lib/demo/data";
import { hasDemoSession } from "@/lib/demo/auth";
import { createClient } from "@/lib/supabase/server";

type ProfileRow = {
  id: string;
  full_name: string | null;
  email: string;
  status: string;
  created_at: string;
};

type Option = {
  id: string;
  name: string;
};

export default async function UsersSettingsPage() {
  let profiles: ProfileRow[] = demoProfiles;
  let roles: Option[] = demoRoles.map(({ id, name }) => ({ id, name }));
  let departments: Option[] = demoDepartments.map(({ id, name }) => ({ id, name }));

  if (!(await hasDemoSession())) {
    const supabase = await createClient();
    const [profilesResult, rolesResult, departmentsResult] = await Promise.all([
      supabase.from("profiles").select("id, full_name, email, status, created_at").order("full_name"),
      supabase.from("roles").select("id, name").order("name"),
      supabase.from("departments").select("id, name").eq("is_active", true).order("name")
    ]);

    profiles = profilesResult.data ?? [];
    roles = rolesResult.data ?? [];
    departments = departmentsResult.data ?? [];
  }

  return (
    <div className="grid min-w-0 gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="min-w-0 space-y-4">
        <div>
          <h1 className="text-2xl font-semibold">Usuarios</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Convites, status de acesso e vinculo com tenant.
          </p>
        </div>
        <Panel className="overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="border-b border-border bg-muted/70 text-left">
              <tr>
                <th className="px-4 py-3 font-medium">Nome</th>
                <th className="px-4 py-3 font-medium">E-mail</th>
                <th className="px-4 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {profiles.map((profile) => (
                <tr key={profile.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium">{profile.full_name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{profile.email}</td>
                  <td className="px-4 py-3">{profile.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>
      <InviteUserForm roles={roles} departments={departments} />
    </div>
  );
}
