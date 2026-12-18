"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { dashboardService } from "@/services/dashboard.service";
import { Card } from "./Card";
import { LoadingBox } from "./LoadingBox";

export function AttendanceChart() {
  const { t } = useLanguage();
  const { data, loading, error, reload } = useAsync(() => dashboardService.getTodayAttendance());

  const slices = data
    ? [
        { key: "present", label: t.dashboard.attendance.present, value: data.present, color: "var(--color-present)" },
        { key: "absent", label: t.dashboard.attendance.absent, value: data.absent, color: "var(--color-absent)" },
        { key: "excused", label: t.dashboard.attendance.excused, value: data.excused, color: "var(--color-excused)" },
      ]
    : [];
  const total = slices.reduce((sum, s) => sum + s.value, 0);
  const percent = data && total > 0 ? Math.round((data.present / total) * 100) : 0;

  return (
    <Card title={t.dashboard.attendance.title}>
      {loading || error ? (
        <LoadingBox error={error} onRetry={reload} />
      ) : (
        <>
          <div dir="ltr" className="relative mx-auto h-64 w-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices}
                  dataKey="value"
                  innerRadius="75%"
                  outerRadius="100%"
                  startAngle={90}
                  endAngle={450}
                  paddingAngle={2}
                  stroke="none"
                >
                  {slices.map((s) => (
                    <Cell key={s.key} fill={s.color} />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <span dir="ltr" className="absolute inset-0 flex items-center justify-center text-4xl font-bold">
              {percent}%
            </span>
          </div>
          <ul className="mt-6 flex justify-center gap-6 text-sm text-muted">
            {slices.map((s) => (
              <li key={s.key} className="flex items-center gap-2">
                <span className="size-3 rounded-full" style={{ backgroundColor: s.color }} />
                {s.label}
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}