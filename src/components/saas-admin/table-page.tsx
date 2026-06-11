import { Panel } from "@/components/ui/panel";
import { requireSaasPermission } from "@/server/actions/saas-admin";
import { createClient } from "@/lib/supabase/server";
import type { ReactNode } from "react";

type Row = Record<string, string | number | boolean | null | undefined>;

export async function AdminTablePage({
  permission,
  title,
  description,
  table,
  columns,
  labels,
  mapRow
}: {
  permission: string;
  title: string;
  description: string;
  table: string;
  columns: string;
  labels: string[];
  mapRow: (row: Row) => ReactNode[];
}) {
  await requireSaasPermission(permission);
  const supabase = await createClient();
  const { data } = await supabase.from(table).select(columns).limit(100).returns<Row[]>();

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 lg:px-6">
      <div className="mb-6">
        <p className="text-sm font-medium text-primary">Admin SaaS</p>
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <Panel className="overflow-x-auto p-0">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-border bg-muted/70 text-left">
            <tr>{labels.map((label) => <th key={label} className="px-4 py-3 font-medium">{label}</th>)}</tr>
          </thead>
          <tbody>
            {(data ?? []).map((row, index) => (
              <tr key={typeof row.id === "string" ? row.id : index} className="border-b border-border last:border-0">
                {mapRow(row).map((value, cellIndex) => <td key={cellIndex} className="px-4 py-3">{value ?? "-"}</td>)}
              </tr>
            ))}
            {!data?.length ? <tr><td className="px-4 py-6 text-muted-foreground" colSpan={labels.length}>Sem registros.</td></tr> : null}
          </tbody>
        </table>
      </Panel>
    </main>
  );
}
