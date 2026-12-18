// Week helpers. A nursery week starts on Sunday (like in Jordan).
// Dates are "YYYY-MM-DD" strings in local time.

import { toISODate } from "@/i18n/format";

// "2026-12-06" -> Date (local time, no timezone surprises)
export function parseISODate(iso: string) {
  const [year, month, day] = iso.split("-").map(Number);
  return new Date(year, month - 1, day);
}

// The Sunday that starts the week of `date` (today by default)
export function weekStartOf(date: Date = new Date()) {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  d.setDate(d.getDate() - d.getDay()); // getDay(): 0 = Sunday
  return toISODate(d);
}

// Move a date by `days` (negative = back)
export function addDays(iso: string, days: number) {
  const d = parseISODate(iso);
  d.setDate(d.getDate() + days);
  return toISODate(d);
}