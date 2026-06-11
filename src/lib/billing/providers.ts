import { hashBillingPayload, maskBillingPayload } from "@/lib/billing/security";
import type { BillingProvider, BillingWebhookEvent, CheckoutInput } from "@/lib/billing/types";

type MercadoPagoPreferenceResponse = {
  id?: string;
  init_point?: string;
  sandbox_init_point?: string;
  message?: string;
};

export class MercadoPagoProvider implements BillingProvider {
  gateway = "mercado_pago" as const;

  async createCheckout(input: CheckoutInput & { amountCents: number; currency: string; description: string }) {
    const accessToken = process.env.MERCADO_PAGO_ACCESS_TOKEN;
    if (!accessToken) {
      return {
        ok: true,
        checkoutUrl: `/app/assinatura/pendente?mock=mercado_pago&plan=${input.planId}`,
        externalId: `mp_mock_${input.idempotencyKey.slice(0, 16)}`
      };
    }

    const response = await fetch("https://api.mercadopago.com/checkout/preferences", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
        "X-Idempotency-Key": input.idempotencyKey
      },
      body: JSON.stringify({
        items: [
          {
            title: input.description,
            quantity: 1,
            currency_id: input.currency,
            unit_price: input.amountCents / 100
          }
        ],
        external_reference: input.idempotencyKey,
        back_urls: {
          success: input.successUrl,
          pending: input.pendingUrl,
          failure: input.failureUrl
        },
        auto_return: "approved",
        metadata: {
          tenant_id: input.tenantId,
          plan_id: input.planId,
          cycle: input.cycle,
          coupon_code: input.couponCode ?? null
        }
      })
    });

    const data = (await response.json()) as MercadoPagoPreferenceResponse;
    if (!response.ok) return { ok: false, error: data.message ?? "Mercado Pago recusou o checkout." };
    return {
      ok: true,
      checkoutUrl: data.init_point ?? data.sandbox_init_point,
      externalId: data.id
    };
  }

  async fetchWebhookEvent(payload: unknown, headers: Headers): Promise<BillingWebhookEvent> {
    const body = payload as Record<string, unknown>;
    const data = typeof body.data === "object" && body.data ? body.data as Record<string, unknown> : {};
    const externalEventId = String(body.id ?? body.action ?? headers.get("x-request-id") ?? hashBillingPayload(payload));
    const eventType = String(body.type ?? body.action ?? "payment.updated");
    const externalPaymentId = String(data.id ?? body.resource ?? body.id ?? "");
    const status = normalizeMercadoPagoStatus(String(body.status ?? data.status ?? "pending"));

    return {
      gateway: "mercado_pago",
      externalEventId,
      eventType,
      externalPaymentId,
      externalSubscriptionId: typeof body.preapproval_id === "string" ? body.preapproval_id : null,
      status,
      amountCents: typeof body.transaction_amount === "number" ? Math.round(body.transaction_amount * 100) : null,
      currency: typeof body.currency_id === "string" ? body.currency_id : "BRL",
      rawPayload: maskBillingPayload(payload),
      normalizedPayload: {
        paymentId: externalPaymentId,
        status,
        eventType
      }
    };
  }

  async cancelSubscription() {
    return { ok: true };
  }

  async reactivateSubscription() {
    return { ok: false, error: "Reativacao automatica depende do status retornado pelo Mercado Pago." };
  }
}

export class FutureBillingProvider implements BillingProvider {
  constructor(public gateway: "stripe" | "asaas") {}

  async createCheckout() {
    return { ok: false, error: `${this.gateway} ainda esta preparado como adaptador futuro.` };
  }

  async fetchWebhookEvent(): Promise<BillingWebhookEvent> {
    throw new Error(`${this.gateway} ainda nao processa webhooks.`);
  }

  async cancelSubscription() {
    return { ok: false, error: `${this.gateway} ainda nao cancela assinaturas.` };
  }

  async reactivateSubscription() {
    return { ok: false, error: `${this.gateway} ainda nao reativa assinaturas.` };
  }
}

export function createBillingProvider(gateway = process.env.BILLING_DEFAULT_GATEWAY ?? "mercado_pago"): BillingProvider {
  if (gateway === "stripe") return new FutureBillingProvider("stripe");
  if (gateway === "asaas") return new FutureBillingProvider("asaas");
  return new MercadoPagoProvider();
}

function normalizeMercadoPagoStatus(status: string) {
  if (status === "approved") return "approved";
  if (status === "rejected") return "rejected";
  if (status === "cancelled" || status === "canceled") return "cancelled";
  if (status === "refunded") return "refunded";
  if (status === "in_process" || status === "pending") return "pending";
  return "pending";
}
