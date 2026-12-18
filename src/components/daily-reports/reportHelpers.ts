import type { ChildMood } from "@/types";

export interface MoodMeta {
  value: ChildMood;
  labelAr: string;
  labelEn: string;
  badgeClasses: string;
  dotClass: string;
  selectedClasses: string;
}

export const MOOD_OPTIONS: MoodMeta[] = [
  {
    value: "happy",
    labelAr: "سعيد / نشيط",
    labelEn: "Happy",
    badgeClasses: "bg-emerald-50 text-present",
    dotClass: "bg-present",
    selectedClasses: "border-present bg-emerald-50 text-present",
  },
  {
    value: "calm",
    labelAr: "هادئ",
    labelEn: "Calm",
    badgeClasses: "bg-sky-50 text-sky-700",
    dotClass: "bg-sky-500",
    selectedClasses: "border-sky-500 bg-sky-50 text-sky-700",
  },
  {
    value: "tired",
    labelAr: "متعب / نعسان",
    labelEn: "Tired",
    badgeClasses: "bg-amber-50 text-stat-orange",
    dotClass: "bg-stat-orange",
    selectedClasses: "border-stat-orange bg-amber-50 text-stat-orange",
  },
  {
    value: "fussy",
    labelAr: "متقلب المزاج",
    labelEn: "Fussy",
    badgeClasses: "bg-orange-50 text-orange-700",
    dotClass: "bg-orange-500",
    selectedClasses: "border-orange-500 bg-orange-50 text-orange-700",
  },
  {
    value: "sick",
    labelAr: "مريض / متوعك",
    labelEn: "Sick",
    badgeClasses: "bg-red-50 text-absent",
    dotClass: "bg-absent",
    selectedClasses: "border-absent bg-red-50 text-absent",
  },
];

export function getMoodMeta(mood: ChildMood): MoodMeta {
  return MOOD_OPTIONS.find((m) => m.value === mood) ?? MOOD_OPTIONS[0];
}

export function formatMealValue(value: string | undefined, isArabic: boolean): string {
  if (!value) return "—";
  const normalized = value.trim().toLowerCase();
  if (normalized === "all" || normalized === "أكل الكل" || normalized === "الكل") {
    return isArabic ? "أكل الكل" : "Ate all";
  }
  if (normalized === "half" || normalized === "أكل النصف" || normalized === "النصف") {
    return isArabic ? "أكل النصف" : "Ate half";
  }
  if (normalized === "none" || normalized === "لم يأكل") {
    return isArabic ? "لم يأكل" : "Did not eat";
  }
  return value;
}

export function normalizeMealKey(value?: string): string {
  if (!value) return "";
  const normalized = value.trim().toLowerCase();
  if (normalized === "all" || normalized === "أكل الكل" || normalized === "الكل") return "all";
  if (normalized === "half" || normalized === "أكل النصف" || normalized === "النصف") return "half";
  if (normalized === "none" || normalized === "لم يأكل") return "none";
  return value.trim();
}

export function getMealLabel(key: string, isArabic: boolean): string {
  switch (key) {
    case "breakfast":
      return isArabic ? "الفطور" : "Breakfast";
    case "lunch":
      return isArabic ? "الغداء" : "Lunch";
    case "snack":
      return isArabic ? "وجبة خفيفة" : "Snack";
    default:
      return key;
  }
}

export function getTodayDateString(): string {
  return new Date().toLocaleDateString("en-CA");
}
