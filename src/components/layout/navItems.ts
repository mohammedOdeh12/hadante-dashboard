import {
  Bell,
  CalendarCheck2,
  CalendarDays,
  Contact,
  CreditCard,
  FileText,
  GraduationCap,
  Images,
  LayoutGrid,
  Megaphone,
  NotebookPen,
  Shapes,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Dictionary } from "@/i18n/ar";

export interface NavItem {
  href: string;
  labelKey: keyof Dictionary["nav"];
  icon: LucideIcon;
}

export const navItems: NavItem[] = [
  { href: "/dashboard", labelKey: "dashboard", icon: LayoutGrid },
  { href: "/children", labelKey: "children", icon: Users },
  { href: "/attendance", labelKey: "attendance", icon: CalendarCheck2 },
  { href: "/classes", labelKey: "classes", icon: Shapes },
  { href: "/parents", labelKey: "parents", icon: Contact },
  { href: "/teachers", labelKey: "teachers", icon: GraduationCap },
  { href: "/subscriptions", labelKey: "subscriptions", icon: CreditCard },
  { href: "/daily-reports", labelKey: "dailyReports", icon: FileText },
  { href: "/weekly-notes", labelKey: "weeklyNotes", icon: NotebookPen },
  { href: "/media", labelKey: "media", icon: Images },
  { href: "/schedule", labelKey: "schedule", icon: CalendarDays },
  { href: "/announcements", labelKey: "announcements", icon: Megaphone },
  { href: "/notifications", labelKey: "notifications", icon: Bell },
  // { href: "/settings", labelKey: "settings", icon: Settings },
];
