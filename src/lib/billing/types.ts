export type BillingCycle = "monthly" | "yearly";
export type BillingGateway = "mercado_pago" | "stripe" | "asaas";
export type BillingStatus = "created" | "approved" | "pending" | "rejected" | "cancelled" | "refunded" | "failed";

export type CheckoutInput = {
  tenantId: string;
  planId: string;
  cycle: BillingCycle;
  couponCode?: string | null;
  successUrl: string;
  pendingUrl: string;
  failureUrl: string;
  idempotencyKey: string;
};

export type CheckoutResult = {
  ok: boolean;
  checkoutUrl?: string;
  externalId?: string;
  error?: string;
};

export type BillingWebhookEvent = {
  gateway: BillingGateway;
  externalEventId: string;
  eventType: string;
  externalPaymentId?: string | null;
  externalSubscriptionId?: string | null;
  status: BillingStatus;
  amountCents?: number | null;
  currency?: string | null;
  rawPayload: unknown;
  normalizedPayload: Record<string, unknown>;
};

export interface BillingProvider {
  gateway: BillingGateway;
  createCheckout(input: CheckoutInput & { amountCents: number; currency: string; description: string }): Promise<CheckoutResult>;
  fetchWebhookEvent(payload: unknown, headers: Headers): Promise<BillingWebhookEvent>;
  cancelSubscription(externalId: string): Promise<{ ok: boolean; error?: string }>;
  reactivateSubscription(externalId: string): Promise<{ ok: boolean; error?: string }>;
}
