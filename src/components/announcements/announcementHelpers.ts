import {
  AlertTriangle,
  CalendarDays,
  Megaphone,
  Sun,
  type LucideIcon,
} from "lucide-react";
import type { AnnouncementType } from "@/types";

export const ANNOUNCEMENT_TYPE_VALUES: AnnouncementType[] = [
  "general",
  "event",
  "holiday",
  "urgent",
];

export function getAnnouncementTypeMeta(type: AnnouncementType): {
  labelAr: string;
  labelEn: string;
  badgeClasses: string;
  iconClasses: string;
  accentBar: string;
  icon: LucideIcon;
} {
  switch (type) {
    case "event":
      return {
        labelAr: "فعالية / رحلة",
        labelEn: "Event",
        badgeClasses: "bg-sky-50 text-sky-700",
        iconClasses: "bg-sky-50 text-sky-700",
        accentBar: "bg-sky-500",
        icon: CalendarDays,
      };
    case "holiday":
      return {
        labelAr: "عطلة رسمية",
        labelEn: "Holiday",
        badgeClasses: "bg-emerald-50 text-present",
        iconClasses: "bg-emerald-50 text-present",
        accentBar: "bg-emerald-500",
        icon: Sun,
      };
    case "urgent":
      return {
        labelAr: "تنبيه عاجل",
        labelEn: "Urgent",
        badgeClasses: "bg-red-50 text-absent",
        iconClasses: "bg-red-50 text-absent",
        accentBar: "bg-absent",
        icon: AlertTriangle,
      };
    default:
      return {
        labelAr: "إعلان عام",
        labelEn: "General",
        badgeClasses: "bg-primary-soft text-primary",
        iconClasses: "bg-primary-soft text-primary",
        accentBar: "bg-primary",
        icon: Megaphone,
      };
  }
}

export function formatAnnouncementDate(
  value: string | undefined,
  isArabic: boolean
): string {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return parsed.toLocaleString(isArabic ? "ar-JO" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
