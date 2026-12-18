"use client";

import { CircleAlert, CreditCard, FileText, UserPlus, type LucideIcon } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { formatRelativeTime } from "@/i18n/format";
import { useAsync } from "@/hooks/useAsync";
import { dashboardService } from "@/services/dashboard.service";
import type { ActivityType } from "@/types";
import { Card } from "./Card";
import { LoadingBox } from "./LoadingBox";

const activityStyles: Record<ActivityType, { icon: LucideIcon; className: string }> = {
  child_registered: { icon: UserPlus, className: "bg-blue-50 text-stat-blue" },
  subscription_renewed: { icon: CreditCard, className: "bg-primary-soft text-stat-teal" },
  daily_report_sent: { icon: FileText, className: "bg-orange-50 text-stat-orange" },
  system_alert: { icon: CircleAlert, className: "bg-red-50 text-absent" },
};

export function RecentActivities() {
  const { t, lang } = useLanguage();
  const { data, loading, error, reload } = useAsync(() => dashboardService.getRecentActivities(4));

  return (
    <Card title={t.dashboard.activities.title}>
      {loading || error ? (
        <LoadingBox error={error} onRetry={reload} />
      ) : data && data.length > 0 ? (
        <ul className="space-y-2">
          {data.map((activity) => {
            const style = activityStyles[activity.type];
            const Icon = style.icon;
            return (
              <li
                key={activity.id}
                className="flex items-center gap-4 rounded-xl p-4 transition-colors hover:bg-page"
              >
                <span className={`flex size-12 shrink-0 items-center justify-center rounded-full ${style.className}`}>
                  <Icon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{activity.actorName}</p>
                  <p className="truncate text-sm text-muted">
                    {activity.message ?? t.dashboard.activities.types[activity.type]}
                  </p>
                </div>
                <time dateTime={activity.createdAt} className="shrink-0 text-sm text-muted">
                  {formatRelativeTime(activity.createdAt, lang)}
                </time>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="py-8 text-center text-sm text-muted">{t.dashboard.activities.empty}</p>
      )}
    </Card>
  );
}