import { describe, expect, it } from "vitest";
import { calculateDailySummary, nextClockEntryType, validateClockSequence } from "./engine";
import type { ClockEntry, WorkScheduleDay } from "./types";

const schedule: WorkScheduleDay = {
  weekday: 1,
  expectedStart: "08:00",
  expectedEnd: "17:00",
  breakMinutes: 60,
  expectedMinutes: 480,
  isWorkday: true,
  lateToleranceMinutes: 5,
  earlyLeaveToleranceMinutes: 5,
  overtimeToleranceMinutes: 10
};

describe("time clock engine", () => {
  it("suggests the next expected action", () => {
    expect(nextClockEntryType([])).toBe("clock_in");
    expect(nextClockEntryType([{ entryType: "clock_in", occurredAt: new Date("2026-06-10T08:00:00Z") }])).toBe("break_start");
  });

  it("blocks invalid double clock-in", () => {
    const entries: ClockEntry[] = [{ entryType: "clock_in", occurredAt: new Date("2026-06-10T08:00:00Z") }];
    expect(validateClockSequence(entries, "clock_in", new Date("2026-06-10T08:10:00Z")).valid).toBe(false);
  });

  it("calculates a complete work day", () => {
    const summary = calculateDailySummary(
      [
        { entryType: "clock_in", occurredAt: new Date("2026-06-10T08:00:00") },
        { entryType: "break_start", occurredAt: new Date("2026-06-10T12:00:00") },
        { entryType: "break_end", occurredAt: new Date("2026-06-10T13:00:00") },
        { entryType: "clock_out", occurredAt: new Date("2026-06-10T17:00:00") }
      ],
      schedule
    );
    expect(summary.workedMinutes).toBe(480);
    expect(summary.breakMinutes).toBe(60);
    expect(summary.balanceMinutes).toBe(0);
  });

  it("calculates late arrival and overtime", () => {
    const summary = calculateDailySummary(
      [
        { entryType: "clock_in", occurredAt: new Date("2026-06-10T08:20:00") },
        { entryType: "clock_out", occurredAt: new Date("2026-06-10T18:00:00") }
      ],
      schedule
    );
    expect(summary.lateMinutes).toBe(15);
    expect(summary.overtimeMinutes).toBe(90);
  });
});
