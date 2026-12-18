"use client";

import {
  CalendarCheck2,
  CheckCircle2,
  Clock,
  HelpCircle,
  XCircle,
} from "lucide-react";
import type { AttendanceCopy } from "./attendance.copy";

export interface DailyAttendanceStats {
  present: number;
  late: number;
  absentOrExcused: number;
  unrecorded: number;
}

export interface LogAttendanceStats {
  total: number;
  present: number;
  late: number;
  absentOrExcused: number;
}

interface AttendanceStatsProps {
  mode: "daily" | "log";
  dailyStats: DailyAttendanceStats;
  logStats: LogAttendanceStats;
  copy: AttendanceCopy["stats"];
}

export function AttendanceStats({
  mode,
  dailyStats,
  logStats,
  copy,
}: AttendanceStatsProps) {
  const isDaily = mode === "daily";

  const cards = [
    ...(!isDaily
      ? [
          {
            label: copy.total,
            value: logStats.total,
            icon: CalendarCheck2,
            iconClasses: "bg-primary-soft text-primary",
          },
        ]
      : []),
    {
      label: copy.present,
      value: isDaily ? dailyStats.present : logStats.present,
      icon: CheckCircle2,
      iconClasses: "bg-emerald-50 text-present",
    },
    {
      label: copy.late,
      value: isDaily ? dailyStats.late : logStats.late,
      icon: Clock,
      iconClasses: "bg-amber-50 text-stat-orange",
    },
    {
      label: copy.absentOrExcused,
      value: isDaily ? dailyStats.absentOrExcused : logStats.absentOrExcused,
      icon: XCircle,
      iconClasses: "bg-red-50 text-absent",
    },
    ...(isDaily
      ? [
          {
            label: copy.unrecorded,
            value: dailyStats.unrecorded,
            icon: HelpCircle,
            iconClasses: "bg-page text-muted",
          },
        ]
      : []),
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
