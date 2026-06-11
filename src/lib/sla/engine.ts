import { addBusinessMinutes, businessMinutesBetween } from "./business-time";
import type { BusinessCalendar, SlaInstanceLike, SlaState, TicketLifecycle } from "./types";

export function calculateDueAt(calendar: BusinessCalendar, startsAt: Date, durationMinutes: number) {
  return addBusinessMinutes(calendar, startsAt, durationMinutes);
}

export function calculateSlaProgress(
  calendar: BusinessCalendar,
  instance: SlaInstanceLike,
  now = new Date(),
  nearBreachPercent = 80
) {
  if (instance.state === "cancelled" || instance.state === "not_applicable") {
    return { state: instance.state, consumedMinutes: 0, remainingMinutes: null, progressPercent: 0 };
  }

  if (instance.fulfilledAt) {
    const consumed = businessMinutesBetween(calendar, instance.startsAt, instance.fulfilledAt);
    return {
      state: "fulfilled" as SlaState,
      consumedMinutes: consumed,
      remainingMinutes: Math.max(instance.durationMinutes - consumed, 0),
      progressPercent: Math.min((consumed / instance.durationMinutes) * 100, 100)
    };
  }

  if (instance.pausedAt || instance.state === "paused") {
    const consumed = instance.consumedMinutes ?? businessMinutesBetween(calendar, instance.startsAt, instance.pausedAt ?? now);
    return {
      state: "paused" as SlaState,
      consumedMinutes: consumed,
      remainingMinutes: Math.max(instance.durationMinutes - consumed, 0),
      progressPercent: Math.min((consumed / instance.durationMinutes) * 100, 100)
    };
  }

  const consumed = businessMinutesBetween(calendar, instance.startsAt, now);
  const progressPercent = Math.min((consumed / instance.durationMinutes) * 100, 100);
  const breached = now > instance.dueAt || consumed >= instance.durationMinutes;
  const state: SlaState = breached
    ? "breached"
    : progressPercent >= nearBreachPercent
      ? "at_risk"
      : "running";

  return {
    state,
    consumedMinutes: consumed,
    remainingMinutes: Math.max(instance.durationMinutes - consumed, 0),
    progressPercent
  };
}

export function firstResponseMinutes(calendar: BusinessCalendar, lifecycle: TicketLifecycle) {
  if (!lifecycle.firstPublicAgentReplyAt) return null;
  return businessMinutesBetween(calendar, lifecycle.createdAt, lifecycle.firstPublicAgentReplyAt);
}

export function resolutionMinutes(calendar: BusinessCalendar, lifecycle: TicketLifecycle) {
  if (!lifecycle.resolvedAt) return null;
  return Math.max(
    businessMinutesBetween(calendar, lifecycle.createdAt, lifecycle.resolvedAt) - (lifecycle.pausedMinutes ?? 0),
    0
  );
}

export function shouldPauseSla(status: string, pauseRules: string[]) {
  return pauseRules.includes(status);
}
