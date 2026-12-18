"use client";

import { AlertTriangle, CalendarDays, Megaphone, Pin } from "lucide-react";
import type { Announcement } from "@/types";
import type { AnnouncementsCopy } from "./announcements.copy";

interface AnnouncementStatsProps {
  announcements: Announcement[];
  copy: AnnouncementsCopy["stats"];
}

export function AnnouncementStats({
  announcements,
  copy,
}: AnnouncementStatsProps) {
  const pinnedCount = announcements.filter((a) => a.isPinned).length;
  const urgentCount = announcements.filter((a) => a.type === "urgent").length;
  const eventsAndHolidaysCount = announcements.filter(
    (a) => a.type === "event" || a.type === "holiday"
  ).length;

  const cards = [
    {
      label: copy.total,
      value: announcements.length,
      icon: Megaphone,
      iconClasses: "bg-primary-soft text-primary",
    },
    {
      label: copy.pinned,
      value: pinnedCount,
      icon: Pin,
      iconClasses: "bg-amber-50 text-stat-orange",
    },
    {
      label: copy.urgent,
      value: urgentCount,
      icon: AlertTriangle,
      iconClasses: "bg-red-50 text-absent",
    },
    {
      label: copy.eventsAndHolidays,
      value: eventsAndHolidaysCount,
      icon: CalendarDays,
      iconClasses: "bg-sky-50 text-sky-700",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ label, value, icon: Icon, iconClasses }) => (
        <div
          key={label}
          className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm"
        >
          <span
            className={`flex size-12 shrink-0 items-center justify-center rounded-xl ${iconClasses}`}
          >
            <Icon className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">{label}</p>
            <p className="text-2xl font-bold text-ink">{value}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
