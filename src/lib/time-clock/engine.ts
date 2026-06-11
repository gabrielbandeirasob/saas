import type { ClockEntry, ClockEntryType, DailySummary, WorkScheduleDay } from "./types";

const validNext: Record<ClockEntryType | "none", ClockEntryType[]> = {
  none: ["clock_in"],
  clock_in: ["break_start", "clock_out"],
  break_start: ["break_end"],
  break_end: ["break_start", "clock_out"],
  clock_out: ["extra_in"],
  extra_in: ["extra_out"],
  extra_out: ["extra_in"]
};

function minutesBetween(start: Date, end: Date) {
  return Math.max(Math.floor((end.getTime() - start.getTime()) / 60_000), 0);
}

function parseTime(date: Date, value?: string | null) {
  if (!value) return null;
  const [hours = "0", minutes = "0"] = value.split(":");
  const result = new Date(date);
  result.setHours(Number(hours), Number(minutes), 0, 0);
  return result;
}

export function nextClockEntryType(entries: ClockEntry[]): ClockEntryType {
  const last = [...entries].sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime()).at(-1);
  return validNext[last?.entryType ?? "none"][0];
}

export function validateClockSequence(entries: ClockEntry[], nextType: ClockEntryType, now = new Date()) {
  const previousEntry = [...entries].sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime()).at(-1);
  if (previousEntry && now.getTime() - previousEntry.occurredAt.getTime() < 30_000) {
    return { valid: false, message: "Aguarde alguns segundos antes de registrar novamente." };
  }

  if (now.getTime() > Date.now() + 5 * 60_000) {
    return { valid: false, message: "Nao e permitido registrar ponto futuro." };
  }

  const lastType = previousEntry?.entryType ?? "none";
  if (!validNext[lastType].includes(nextType)) {
    return { valid: false, message: "Sequencia de ponto invalida." };
  }
  return { valid: true, message: "OK" };
}

export function calculateDailySummary(entries: ClockEntry[], schedule?: WorkScheduleDay | null): DailySummary {
  const ordered = [...entries].sort((a, b) => a.occurredAt.getTime() - b.occurredAt.getTime());
  let workStart: Date | null = null;
  let breakStart: Date | null = null;
  let workedMinutes = 0;
  let breakMinutes = 0;
  const warnings: string[] = [];

  for (const entry of ordered) {
    if (entry.entryType === "clock_in" || entry.entryType === "extra_in") {
      if (workStart) warnings.push("Entrada duplicada ignorada no calculo.");
      workStart = entry.occurredAt;
    }
    if (entry.entryType === "break_start" && workStart) {
      workedMinutes += minutesBetween(workStart, entry.occurredAt);
      breakStart = entry.occurredAt;
      workStart = null;
    }
    if (entry.entryType === "break_end" && breakStart) {
      breakMinutes += minutesBetween(breakStart, entry.occurredAt);
      workStart = entry.occurredAt;
      breakStart = null;
    }
    if ((entry.entryType === "clock_out" || entry.entryType === "extra_out") && workStart) {
      workedMinutes += minutesBetween(workStart, entry.occurredAt);
      workStart = null;
    }
  }

  const expectedMinutes = schedule?.isWorkday ? schedule.expectedMinutes : 0;
  const firstEntry = ordered[0]?.occurredAt;
  const lastEntry = ordered.at(-1)?.occurredAt;
  const expectedStart = firstEntry ? parseTime(firstEntry, schedule?.expectedStart) : null;
  const expectedEnd = firstEntry ? parseTime(firstEntry, schedule?.expectedEnd) : null;
  const lateMinutes =
    firstEntry && expectedStart
      ? Math.max(minutesBetween(expectedStart, firstEntry) - (schedule?.lateToleranceMinutes ?? 0), 0)
      : expectedMinutes > 0
        ? expectedMinutes
        : 0;
  const earlyLeaveMinutes =
    lastEntry && expectedEnd
      ? Math.max(minutesBetween(lastEntry, expectedEnd) - (schedule?.earlyLeaveToleranceMinutes ?? 0), 0)
      : 0;
  const balanceMinutes = workedMinutes - expectedMinutes;

  return {
    workedMinutes,
    breakMinutes,
    expectedMinutes,
    balanceMinutes,
    overtimeMinutes: Math.max(balanceMinutes - (schedule?.overtimeToleranceMinutes ?? 0), 0),
    lateMinutes,
    earlyLeaveMinutes,
    absenceMinutes: expectedMinutes > 0 && workedMinutes === 0 ? expectedMinutes : 0,
    warnings
  };
}
