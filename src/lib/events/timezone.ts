export const CAMPUS_TIMEZONE = "Europe/Istanbul";
export const CAMPUS_LOCALE = "tr-TR";

/** Formats a UTC Date in Europe/Istanbul (tr-TR) with date and time. */
export function formatIstanbulDateTime(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(CAMPUS_LOCALE, {
    timeZone: CAMPUS_TIMEZONE,
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

/** Formats only the time (HH:mm) in Europe/Istanbul. */
export function formatIstanbulTime(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat(CAMPUS_LOCALE, {
    timeZone: CAMPUS_TIMEZONE,
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}

/** Formats a time range in Europe/Istanbul, e.g. "22 Aralık 2026, 14:00 - 16:00". */
export function formatIstanbulTimeRange(
  startsAt: Date | string,
  endsAt: Date | string,
): string {
  const start = typeof startsAt === "string" ? new Date(startsAt) : startsAt;
  const end = typeof endsAt === "string" ? new Date(endsAt) : endsAt;

  const datePart = new Intl.DateTimeFormat(CAMPUS_LOCALE, {
    timeZone: CAMPUS_TIMEZONE,
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(start);

  return `${datePart}, ${formatIstanbulTime(start)} - ${formatIstanbulTime(end)}`;
}

/** Returns YYYY-MM-DD in Europe/Istanbul for grouping calendar events by day. */
export function getIstanbulDateKey(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CAMPUS_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(value);

  const year = parts.find((p) => p.type === "year")?.value ?? "0000";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/** Formats a UTC Date for an HTML <input type="datetime-local"> in Europe/Istanbul. */
export function toIstanbulDatetimeLocal(date: Date | string): string {
  const value = typeof date === "string" ? new Date(date) : date;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: CAMPUS_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(value);

  const get = (type: string) =>
    parts.find((p) => p.type === type)?.value ?? "00";
  const hour = get("hour") === "24" ? "00" : get("hour");
  return `${get("year")}-${get("month")}-${get("day")}T${hour}:${get("minute")}`;
}

/**
 * Parses an HTML datetime-local string (interpreted as Europe/Istanbul UTC+3) into a UTC Date.
 * Also accepts full ISO strings with explicit timezone offsets.
 */
export function parseIstanbulDatetimeInput(input: string): Date {
  const trimmed = input.trim();
  if (/[zZ]$|[+-]\d{2}:\d{2}$/.test(trimmed)) {
    return new Date(trimmed);
  }
  // Turkey uses permanent UTC+3 since 2016
  return new Date(`${trimmed}:00+03:00`);
}
