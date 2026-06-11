import type { BusinessCalendar, CalendarException } from "./types";

const minuteMs = 60_000;
const dayMs = 24 * 60 * minuteMs;

function parseMinutes(value: string) {
  const [hours = "0", minutes = "0"] = value.split(":");
  return Number(hours) * 60 + Number(minutes);
}

function atMinutes(day: Date, minutes: number) {
  const result = new Date(day);
  result.setUTCHours(0, minutes, 0, 0);
  return result;
}

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function startOfUtcDay(date: Date) {
  const result = new Date(date);
  result.setUTCHours(0, 0, 0, 0);
  return result;
}

function exceptionIntervals(day: Date, exception: CalendarException) {
  if (exception.isClosed) return [];
  if (!exception.startsAt || !exception.endsAt) return [];
  return [{ start: atMinutes(day, parseMinutes(exception.startsAt)), end: atMinutes(day, parseMinutes(exception.endsAt)) }];
}

export function getBusinessIntervalsForDay(calendar: BusinessCalendar, date: Date) {
  const day = startOfUtcDay(date);
  if (calendar.is24x7) {
    return [{ start: day, end: new Date(day.getTime() + dayMs) }];
  }

  const key = dayKey(day);
  const exception = calendar.exceptions?.find((item) => item.date === key);
  if (exception) return exceptionIntervals(day, exception);

  const holiday = calendar.holidays?.find((item) => item.date === key && item.isActive !== false);
  if (holiday) return [];

  const weekday = day.getUTCDay();
  return calendar.schedules
    .filter((schedule) => schedule.weekday === weekday)
    .map((schedule) => ({
      start: atMinutes(day, parseMinutes(schedule.startsAt)),
      end: atMinutes(day, parseMinutes(schedule.endsAt))
    }))
    .filter((interval) => interval.start < interval.end)
    .sort((left, right) => left.start.getTime() - right.start.getTime());
}

export function addBusinessMinutes(calendar: BusinessCalendar, start: Date, minutes: number) {
  if (minutes <= 0) return start;
  let cursor = new Date(start);
  let remaining = minutes;
  let guard = 0;

  while (remaining > 0 && guard < 370) {
    const intervals = getBusinessIntervalsForDay(calendar, cursor);
    for (const interval of intervals) {
      if (cursor >= interval.end) continue;
      const effectiveStart = cursor > interval.start ? cursor : interval.start;
      const available = Math.floor((interval.end.getTime() - effectiveStart.getTime()) / minuteMs);
      if (available <= 0) continue;
      if (remaining <= available) {
        return new Date(effectiveStart.getTime() + remaining * minuteMs);
      }
      remaining -= available;
      cursor = interval.end;
    }

    const nextDay = startOfUtcDay(new Date(cursor.getTime() + dayMs));
    cursor = nextDay;
    guard += 1;
  }

  throw new Error("Unable to calculate SLA due date within calendar bounds.");
}

export function businessMinutesBetween(calendar: BusinessCalendar, start: Date, end: Date) {
  if (end <= start) return 0;
  let cursor = new Date(start);
  let consumed = 0;
  let guard = 0;

  while (cursor < end && guard < 370) {
    const intervals = getBusinessIntervalsForDay(calendar, cursor);
    for (const interval of intervals) {
      if (end <= interval.start || cursor >= interval.end) continue;
      const effectiveStart = cursor > interval.start ? cursor : interval.start;
      const effectiveEnd = end < interval.end ? end : interval.end;
      if (effectiveEnd > effectiveStart) {
        consumed += Math.floor((effectiveEnd.getTime() - effectiveStart.getTime()) / minuteMs);
      }
    }
    cursor = startOfUtcDay(new Date(cursor.getTime() + dayMs));
    guard += 1;
  }

  return consumed;
}

export const defaultBusinessCalendar: BusinessCalendar = {
  timezone: "America/Sao_Paulo",
  schedules: [
    { weekday: 1, startsAt: "08:00", endsAt: "12:00" },
    { weekday: 1, startsAt: "13:00", endsAt: "18:00" },
    { weekday: 2, startsAt: "08:00", endsAt: "12:00" },
    { weekday: 2, startsAt: "13:00", endsAt: "18:00" },
    { weekday: 3, startsAt: "08:00", endsAt: "12:00" },
    { weekday: 3, startsAt: "13:00", endsAt: "18:00" },
    { weekday: 4, startsAt: "08:00", endsAt: "12:00" },
    { weekday: 4, startsAt: "13:00", endsAt: "18:00" },
    { weekday: 5, startsAt: "08:00", endsAt: "12:00" },
    { weekday: 5, startsAt: "13:00", endsAt: "18:00" },
    { weekday: 6, startsAt: "08:00", endsAt: "12:00" }
  ],
  exceptions: [],
  holidays: []
};
