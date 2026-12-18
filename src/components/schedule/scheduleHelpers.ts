import type { ProgramDayKey } from "@/types";

export interface DayMeta {
  key: ProgramDayKey;
  labelAr: string;
  labelEn: string;
  shortAr: string;
  shortEn: string;
  accentBar: string;
  badgeClasses: string;
}

export const ALL_WEEK_DAYS: DayMeta[] = [
  {
    key: "sunday",
    labelAr: "الأحد",
    labelEn: "Sunday",
    shortAr: "أحد",
    shortEn: "Sun",
    accentBar: "bg-primary",
    badgeClasses: "bg-primary-soft text-primary",
  },
  {
    key: "monday",
    labelAr: "الإثنين",
    labelEn: "Monday",
    shortAr: "إثنين",
    shortEn: "Mon",
    accentBar: "bg-sky-500",
    badgeClasses: "bg-sky-50 text-sky-700",
  },
  {
    key: "tuesday",
    labelAr: "الثلاثاء",
    labelEn: "Tuesday",
    shortAr: "ثلاثاء",
    shortEn: "Tue",
    accentBar: "bg-emerald-500",
    badgeClasses: "bg-emerald-50 text-present",
  },
  {
    key: "wednesday",
    labelAr: "الأربعاء",
    labelEn: "Wednesday",
    shortAr: "أربعاء",
    shortEn: "Wed",
    accentBar: "bg-amber-500",
    badgeClasses: "bg-amber-50 text-stat-orange",
  },
  {
    key: "thursday",
    labelAr: "الخميس",
    labelEn: "Thursday",
    shortAr: "خميس",
    shortEn: "Thu",
    accentBar: "bg-purple-500",
    badgeClasses: "bg-purple-50 text-purple-700",
  },
  {
    key: "friday",
    labelAr: "الجمعة",
    labelEn: "Friday",
    shortAr: "جمعة",
    shortEn: "Fri",
    accentBar: "bg-rose-500",
    badgeClasses: "bg-rose-50 text-rose-700",
  },
  {
    key: "saturday",
    labelAr: "السبت",
    labelEn: "Saturday",
    shortAr: "سبت",
    shortEn: "Sat",
    accentBar: "bg-slate-500",
    badgeClasses: "bg-slate-100 text-slate-700",
  },
];

export const WORK_WEEK_DAYS: DayMeta[] = ALL_WEEK_DAYS.slice(0, 5);

const DAY_INDEX = new Map(ALL_WEEK_DAYS.map((d, idx) => [d.key, idx]));

export function getDayMeta(key: ProgramDayKey): DayMeta {
  return ALL_WEEK_DAYS.find((d) => d.key === key) ?? ALL_WEEK_DAYS[0];
}

export function getDayOrder(key: ProgramDayKey): number {
  return DAY_INDEX.get(key) ?? 99;
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatTimeDisplay(time: string): string {
  return time ? time.slice(0, 5) : "—";
}
