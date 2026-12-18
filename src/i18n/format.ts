// Formatting helpers that follow the current language.
// Numbers always use Western digits (0-9), like the Figma design.

import type { Language } from "./LanguageProvider";

const locales: Record<Language, string> = {
  ar: "ar-u-nu-latn", // Arabic words, Western digits
  en: "en-US",
};

export function formatNumber(value: number, lang: Language) {
  return new Intl.NumberFormat(locales[lang]).format(value);
}

export function formatTime(iso: string, lang: Language) {
  return new Intl.DateTimeFormat(locales[lang], { hour: "numeric", minute: "2-digit" }).format(
    new Date(iso),
  );
}

// "2026-01" -> "Jan" / "يناير"
export function formatMonth(yearMonth: string, lang: Language) {
  const [year, month] = yearMonth.split("-").map(Number);
  return new Intl.DateTimeFormat(locales[lang], { month: "short" }).format(
    new Date(year, month - 1, 1),
  );
}

// ISO date -> "15 min ago" / "منذ 15 دقيقة"
export function formatRelativeTime(iso: string, lang: Language, now: Date = new Date()) {
  const rtf = new Intl.RelativeTimeFormat(locales[lang], { numeric: "auto" });
  const seconds = Math.round((new Date(iso).getTime() - now.getTime()) / 1000);
  const abs = Math.abs(seconds);
  if (abs < 60) return rtf.format(seconds, "second");
  if (abs < 3600) return rtf.format(Math.round(seconds / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(seconds / 3600), "hour");
  return rtf.format(Math.round(seconds / 86400), "day");
}

// "2021-03-14" -> age in full years (e.g. 3)
export function calculateAge(dateOfBirth: string, today: Date = new Date()) {
  const birth = new Date(dateOfBirth);
  let age = today.getFullYear() - birth.getFullYear();
  const hadBirthdayThisYear =
    today.getMonth() > birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate());
  if (!hadBirthdayThisYear) age--;
  return Math.max(age, 0);
}

// 3 -> "3 سنوات" / "3 years"
export function formatAge(years: number, lang: Language) {
  if (lang === "en") {
    if (years < 1) return "Under 1 year";
    return years === 1 ? "1 year" : `${years} years`;
  }
  if (years < 1) return "أقل من سنة";
  if (years === 1) return "سنة واحدة";
  if (years === 2) return "سنتان";
  if (years <= 10) return `${years} سنوات`;
  return `${years} سنة`;
}

// "2026-02-01" -> "01/02/2026" (day/month/year, same in both languages)
export function formatDate(isoDate: string) {
  const [year, month, day] = isoDate.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

// A Date -> local "YYYY-MM-DD" (today by default)
export function toISODate(date: Date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}