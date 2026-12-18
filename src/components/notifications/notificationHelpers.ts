import {
  Bell,
  CalendarCheck2,
  CreditCard,
  FileText,
  Image as ImageIcon,
  NotebookPen,
  type LucideIcon,
} from "lucide-react";
import type {
  NotificationRecipientType,
  NotificationType,
  NurseryNotification,
} from "@/types";

export const NOTIFICATIONS_UPDATED_EVENT = "notifications:updated";

export function emitNotificationsUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATED_EVENT));
  }
}

export function getNotificationTypeMeta(type: NotificationType): {
  labelAr: string;
  labelEn: string;
  badgeClasses: string;
  iconClasses: string;
  icon: LucideIcon;
} {
  switch (type) {
    case "attendance":
      return {
        labelAr: "الحضور والانصراف",
        labelEn: "Attendance",
        badgeClasses: "bg-emerald-50 text-present",
        iconClasses: "bg-emerald-50 text-present",
        icon: CalendarCheck2,
      };
    case "daily_report":
      return {
        labelAr: "التقرير اليومي",
        labelEn: "Daily Report",
        badgeClasses: "bg-primary-soft text-primary",
        iconClasses: "bg-primary-soft text-primary",
        icon: FileText,
      };
    case "weekly_observation":
      return {
        labelAr: "التقييم الأسبوعي",
        labelEn: "Weekly Note",
        badgeClasses: "bg-sky-50 text-sky-700",
        iconClasses: "bg-sky-50 text-sky-700",
        icon: NotebookPen,
      };
    case "billing":
      return {
        labelAr: "الأقساط والاشتراكات",
        labelEn: "Billing",
        badgeClasses: "bg-amber-50 text-stat-orange",
        iconClasses: "bg-amber-50 text-stat-orange",
        icon: CreditCard,
      };
    case "gallery":
      return {
        labelAr: "الصور والأنشطة",
        labelEn: "Gallery",
        badgeClasses: "bg-purple-50 text-purple-700",
        iconClasses: "bg-purple-50 text-purple-700",
        icon: ImageIcon,
      };
    default:
      return {
        labelAr: "إشعار عام",
        labelEn: "General",
        badgeClasses: "bg-page text-ink",
        iconClasses: "bg-page text-muted",
        icon: Bell,
      };
  }
}

export function getRecipientTypeMeta(type: NotificationRecipientType): {
  labelAr: string;
  labelEn: string;
  badgeClasses: string;
} {
  switch (type) {
    case "parent":
      return {
        labelAr: "ولي أمر محدد",
        labelEn: "Parent",
        badgeClasses: "bg-primary-soft text-primary",
      };
    case "child":
      return {
        labelAr: "طفل محدد",
        labelEn: "Child",
        badgeClasses: "bg-sky-50 text-sky-700",
      };
    default:
      return {
        labelAr: "جميع الأهالي",
        labelEn: "All Parents",
        badgeClasses: "bg-amber-50 text-stat-orange",
      };
  }
}

export function getRecipientDisplay(
  notification: NurseryNotification,
  isArabic: boolean
): string {
  if (notification.recipientType === "all_parents") {
    return isArabic ? "جميع أولياء الأمور" : "All Parents";
  }
  if (notification.recipientType === "child") {
    return notification.child?.name ?? (isArabic ? "طفل محدد" : "Child");
  }
  return notification.parent?.name ?? (isArabic ? "ولي أمر محدد" : "Parent");
}

export function formatNotificationDate(
  value: string | null | undefined,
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

export const NOTIFICATION_TYPE_VALUES: NotificationType[] = [
  "general",
  "attendance",
  "daily_report",
  "weekly_observation",
  "billing",
  "gallery",
];
