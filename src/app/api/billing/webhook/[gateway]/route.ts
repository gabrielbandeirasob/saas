import { NextRequest } from "next/server";
import { apiError, apiSuccess } from "@/lib/api/response";
import { createBillingProvider } from "@/lib/billing/providers";
import { hashBillingPayload, maskBillingPayload } from "@/lib/billing/security";
import { createAdminClient } from "@/lib/supabase/admin";

export async function POST(request: NextRequest, { params }: { params: Promise<{ gateway: string }> }) {
  const { gateway } = await params;
  const payload = await request.json();
  const signature = request.headers.get("x-signature") ?? request.headers.get("x-hub-signature") ?? null;

  try {
    const provider = createBillingProvider(gateway);
    const event = await provider.fetchWebhookEvent(payload, request.headers);
    const supabase = createAdminClient();
    const payloadHash = hashBillingPayload(payload);

    const { data: webhook, error } = await supabase
      .from("billing_webhook_events")
      .insert({
        gateway: event.gateway,
        external_event_id: event.externalEventId,
        event_type: event.eventType,
        signature,
        payload_hash: payloadHash,
        raw_payload: maskBillingPayload(event.rawPayload),
        normalized_payload: event.normalizedPayload,
        status: "processing"
      })
      .select("id")
      .single();

    if (error) {
      return apiSuccess({ duplicate: true });
    }

    const { data: payment } = event.externalPaymentId
      ? await supabase
        .from("billing_payments")
        .upsert({
          tenant_id: await resolveTenantFromExternalReference(supabase, event),
          gateway: event.gateway,
          external_payment_id: event.externalPaymentId,
          idempotency_key: `${event.gateway}:${event.externalPaymentId}`,
          amount_cents: event.amountCents ?? 0,
          currency: event.currency ?? "BRL",
          status: event.status,
          raw_payload: maskBillingPayload(event.rawPayload),
          normalized_payload: event.normalizedPayload,
          paid_at: event.status === "approved" ? new Date().toISOString() : null
        }, { onConflict: "idempotency_key" })
        .select("tenant_id, invoice_id")
        .single()
      : { data: null };

    if (payment?.invoice_id) {
      await supabase.from("billing_invoices").update({
        status: event.status === "approved" ? "paid" : event.status === "rejected" ? "open" : "pending",
        paid_at: event.status === "approved" ? new Date().toISOString() : null
      }).eq("id", payment.invoice_id);
    }

    await supabase.from("billing_webhook_events").update({
      tenant_id: payment?.tenant_id ?? null,
      status: "processed",
      processed_at: new Date().toISOString()
    }).eq("id", webhook.id);

    return apiSuccess({ processed: true });
  } catch (error) {
    return apiError("billing_webhook_invalid", error instanceof Error ? error.message : "Webhook invalido.", 400);
  }
}

async function resolveTenantFromExternalReference(supabase: ReturnType<typeof createAdminClient>, event: { externalSubscriptionId?: string | null; externalPaymentId?: string | null }) {
  if (event.externalSubscriptionId) {
    const { data } = await supabase
      .from("tenant_subscriptions")
      .select("tenant_id")
      .eq("external_id", event.externalSubscriptionId)
      .maybeSingle();
    if (data?.tenant_id) return data.tenant_id;
  }

  if (event.externalPaymentId) {
    const { data } = await supabase
      .from("billing_invoices")
      .select("tenant_id")
      .eq("external_id", event.externalPaymentId)
      .maybeSingle();
    if (data?.tenant_id) return data.tenant_id;
  }

  throw new Error("Nao foi possivel resolver tenant do evento oficial.");
}
