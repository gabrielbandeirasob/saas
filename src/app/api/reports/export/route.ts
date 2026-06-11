import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";
import { requireAppSession, requirePermission } from "@/lib/auth/session";
import { hasDemoSession } from "@/lib/demo/auth";
import { demoTickets } from "@/lib/demo/data";
import { rowsToCsv, rowsToPdf, rowsToXlsx } from "@/lib/reports/exporters";
import { createClient } from "@/lib/supabase/server";

type Row = Record<string, string | number | boolean | null | undefined>;

const allowedColumns = new Set([
  "protocol",
  "subject",
  "status",
  "priority",
  "channel",
  "department",
  "assignee",
  "contact",
  "created_at",
  "updated_at"
]);

function pickColumns(value: string | null) {
  const requested = (value ?? "protocol,subject,status,priority,channel,department,created_at")
    .split(",")
    .map((item) => item.trim())
    .filter((item) => allowedColumns.has(item));
  return requested.length ? requested : ["protocol", "subject", "status", "priority", "channel", "created_at"];
}

function firstRelation<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] ?? null : value ?? null;
}

function toReportRows(rows: unknown[]): Row[] {
  return rows.map((row) => {
    const item = row as {
      protocol: string;
      subject: string;
      status: string;
      priority: string;
      channel: string;
      created_at: string;
      updated_at: string;
      departments?: { name: string } | { name: string }[] | null;
      assignee?: { full_name: string | null; email: string } | { full_name: string | null; email: string }[] | null;
      contacts?: { full_name: string | null; email: string | null } | { full_name: string | null; email: string | null }[] | null;
    };
    const department = firstRelation(item.departments);
    const assignee = firstRelation(item.assignee);
    const contact = firstRelation(item.contacts);
    return {
      protocol: item.protocol,
      subject: item.subject,
      status: item.status,
      priority: item.priority,
      channel: item.channel,
      department: department?.name ?? "",
      assignee: assignee?.full_name ?? assignee?.email ?? "",
      contact: contact?.full_name ?? contact?.email ?? "",
      created_at: item.created_at,
      updated_at: item.updated_at
    };
  });
}

export async function GET(request: NextRequest) {
  const session = await requireAppSession();
  await requirePermission("reports.export");

  const params = request.nextUrl.searchParams;
  const format = params.get("format") === "xlsx" || params.get("format") === "pdf" ? params.get("format")! : "csv";
  const status = params.get("status");
  const columns = pickColumns(params.get("columns"));
  const idempotencyKey = createHash("sha256")
    .update(`${session.tenantId}:${session.userId}:${request.nextUrl.search}`)
    .digest("hex");

  let rows: Row[];
  if (await hasDemoSession()) {
    rows = toReportRows(demoTickets);
  } else {
    const supabase = await createClient();
    await supabase.from("report_requests").insert({
      tenant_id: session.tenantId,
      requested_by: session.userId,
      report_type: params.get("type") ?? "tickets",
      format,
      status: "processing",
      columns,
      filters: Object.fromEntries(params.entries()),
      idempotency_key: idempotencyKey,
      started_at: new Date().toISOString()
    });

    const query = supabase
      .from("tickets")
      .select("protocol, subject, status, priority, channel, created_at, updated_at, departments(name), assignee:profiles!tickets_assigned_to_tenant_fkey(full_name, email), contacts(full_name, email)")
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(5000);
    if (status) query.eq("status", status);
    const { data } = await query;
    rows = toReportRows(data ?? []);

    await supabase.from("audit_logs").insert({
      tenant_id: session.tenantId,
      actor_id: session.userId,
      action: "reports.export",
      entity_type: "report_requests",
      new_values: { format, columns, filters: Object.fromEntries(params.entries()), rows: rows.length }
    });
  }

  const fileBase = `relatorio-${new Date().toISOString().slice(0, 10)}`;
  if (format === "xlsx") {
    const body = rowsToXlsx(rows, columns);
    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileBase}.xlsx"`
      }
    });
  }

  if (format === "pdf") {
    const body = rowsToPdf(rows, columns, "Relatorio de tickets");
    return new NextResponse(body, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${fileBase}.pdf"`
      }
    });
  }

  return new NextResponse(rowsToCsv(rows, columns), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${fileBase}.csv"`
    }
  });
}
