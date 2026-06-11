export type ClockEntryType =
  | "clock_in"
  | "break_start"
  | "break_end"
  | "clock_out"
  | "extra_in"
  | "extra_out";

export type ClockEntry = {
  id?: string;
  entryType: ClockEntryType;
  occurredAt: Date;
};

export type WorkScheduleDay = {
  weekday: number;
  expectedStart?: string | null;
  expectedEnd?: string | null;
  breakMinutes: number;
  expectedMinutes: number;
  isWorkday: boolean;
  lateToleranceMinutes: number;
  earlyLeaveToleranceMinutes: number;
  overtimeToleranceMinutes: number;
};

export type DailySummary = {
  workedMinutes: number;
  breakMinutes: number;
  expectedMinutes: number;
  balanceMinutes: number;
  overtimeMinutes: number;
  lateMinutes: number;
  earlyLeaveMinutes: number;
  absenceMinutes: number;
  warnings: string[];
};
