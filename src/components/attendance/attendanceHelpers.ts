import {
  CheckCircle2,
  Clock,
  FileCheck2,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import type { AttendanceStatus } from "@/types";

export const ATTENDANCE_STATUS_VALUES: AttendanceStatus[] = [
  "present",
  "late",
  "absent",
  "excused",
];

export function getAttendanceStatusMeta(status: AttendanceStatus): {
  labelAr: string;
  labelEn: string;
  badgeClasses: string;
  activeButtonClasses: string;
  icon: LucideIcon;
} {
  switch (status) {
    case "late":
      return {
        labelAr: "متأخر",
        labelEn: "Late",
        badgeClasses: "bg-amber-50 text-stat-orange",
        activeButtonClasses: "border-amber-300 bg-amber-50 text-stat-orange",
        icon: Clock,
      };
    case "absent":
      return {
        labelAr: "غائب",
        labelEn: "Absent",
        badgeClasses: "bg-red-50 text-absent",
        activeButtonClasses: "border-absent/40 bg-red-50 text-absent",
        icon: XCircle,
      };
    case "excused":
      return {
        labelAr: "بعذر",
        labelEn: "Excused",
        badgeClasses: "bg-sky-50 text-sky-700",
        activeButtonClasses: "border-sky-300 bg-sky-50 text-sky-700",
        icon: FileCheck2,
      };
    default:
      return {
        labelAr: "حاضر",
        labelEn: "Present",
        badgeClasses: "bg-emerald-50 text-present",
        activeButtonClasses: "border-emerald-300 bg-emerald-50 text-present",
        icon: CheckCircle2,
      };
  }
}

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getCurrentTimeString(): string {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return `${hours}:${minutes}`;
}

export function shiftDateString(dateStr: string, deltaDays: number): string {
  const parts = dateStr.split("-").map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return getTodayDateString();
  const d = new Date(parts[0], parts[1] - 1, parts[2] + deltaDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatTimeDisplay(time: string | null | undefined): string {
  return time ? time.slice(0, 5) : "—";
}
