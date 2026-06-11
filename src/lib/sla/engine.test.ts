import { describe, expect, it } from "vitest";
import { addBusinessMinutes, businessMinutesBetween, defaultBusinessCalendar } from "./business-time";
import { calculateSlaProgress, firstResponseMinutes, resolutionMinutes } from "./engine";
import { selectSlaPolicy } from "./policy";

const monFriCalendar = {
  ...defaultBusinessCalendar,
  schedules: defaultBusinessCalendar.schedules.filter((schedule) => schedule.weekday >= 1 && schedule.weekday <= 5)
};

describe("SLA business time", () => {
  it("moves Friday 17:00 plus 4 business hours to Monday 11:00", () => {
    const due = addBusinessMinutes(monFriCalendar, new Date("2026-06-12T17:00:00.000Z"), 240);
    expect(due.toISOString()).toBe("2026-06-15T11:00:00.000Z");
  });

  it("skips lunch interval", () => {
    const due = addBusinessMinutes(defaultBusinessCalendar, new Date("2026-06-10T11:30:00.000Z"), 90);
    expect(due.toISOString()).toBe("2026-06-10T14:00:00.000Z");
  });

  it("skips holidays", () => {
    const calendar = {
      ...monFriCalendar,
      holidays: [{ date: "2026-06-15" }]
    };
    const due = addBusinessMinutes(calendar, new Date("2026-06-12T17:00:00.000Z"), 240);
    expect(due.toISOString()).toBe("2026-06-16T11:00:00.000Z");
  });

  it("supports extraordinary exception hours", () => {
    const calendar = {
      ...monFriCalendar,
      schedules: [],
      exceptions: [{ date: "2026-06-14", isClosed: false, startsAt: "09:00", endsAt: "11:00" }]
    };
    const due = addBusinessMinutes(calendar, new Date("2026-06-13T11:00:00.000Z"), 120);
    expect(due.toISOString()).toBe("2026-06-14T11:00:00.000Z");
  });

  it("calculates consumed business minutes", () => {
    const minutes = businessMinutesBetween(
      defaultBusinessCalendar,
      new Date("2026-06-10T09:00:00.000Z"),
      new Date("2026-06-10T14:00:00.000Z")
    );
    expect(minutes).toBe(240);
  });
});

describe("SLA policy and state", () => {
  it("selects the highest priority matching policy", () => {
    const selected = selectSlaPolicy(
      [
        { id: "base", name: "Base", priorityOrder: 100 },
        { id: "vip", name: "VIP", priorityOrder: 10, ticketPriority: "high" }
      ],
      { priority: "high" }
    );
    expect(selected?.id).toBe("vip");
  });

  it("marks at risk and breached states", () => {
    const startsAt = new Date("2026-06-10T08:00:00.000Z");
    const dueAt = new Date("2026-06-10T10:00:00.000Z");
    const atRisk = calculateSlaProgress(
      defaultBusinessCalendar,
      { startsAt, dueAt, durationMinutes: 120 },
      new Date("2026-06-10T09:40:00.000Z"),
      80
    );
    const breached = calculateSlaProgress(
      defaultBusinessCalendar,
      { startsAt, dueAt, durationMinutes: 120 },
      new Date("2026-06-10T10:10:00.000Z"),
      80
    );
    expect(atRisk.state).toBe("at_risk");
    expect(breached.state).toBe("breached");
  });

  it("preserves consumed time during pause", () => {
    const progress = calculateSlaProgress(defaultBusinessCalendar, {
      startsAt: new Date("2026-06-10T08:00:00.000Z"),
      dueAt: new Date("2026-06-10T12:00:00.000Z"),
      durationMinutes: 240,
      pausedAt: new Date("2026-06-10T09:00:00.000Z"),
      state: "paused"
    });
    expect(progress.state).toBe("paused");
    expect(progress.consumedMinutes).toBe(60);
  });

  it("calculates first response and resolution with pause discount", () => {
    const lifecycle = {
      createdAt: new Date("2026-06-10T08:00:00.000Z"),
      status: "resolved" as const,
      firstPublicAgentReplyAt: new Date("2026-06-10T09:00:00.000Z"),
      resolvedAt: new Date("2026-06-10T11:00:00.000Z"),
      pausedMinutes: 30
    };
    expect(firstResponseMinutes(defaultBusinessCalendar, lifecycle)).toBe(60);
    expect(resolutionMinutes(defaultBusinessCalendar, lifecycle)).toBe(150);
  });
});
