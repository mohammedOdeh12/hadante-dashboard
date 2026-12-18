"use client";

import { CalendarDays, Clock, CreditCard, DollarSign, FileText, Sparkles, Users } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { formatNumber, formatTime } from "@/i18n/format";
import { useAsync } from "@/hooks/useAsync";
import { useNurseryBranding } from "@/components/providers/NurseryBrandingProvider";
import { dashboardService } from "@/services/dashboard.service";
import { AttendanceChart } from "./AttendanceChart";
import { LoadingBox } from "./LoadingBox";
import { QuickActions } from "./QuickActions";
import { RecentActivities } from "./RecentActivities";
import { RevenueChart } from "./RevenueChart";
import { StatCard } from "./StatCard";

function getGreeting(isArabic: boolean): string {
  const hour = new Date().getHours();
  if (hour < 12) return isArabic ? "صباح الخير" : "Good morning";
  if (hour < 18) return isArabic ? "طاب يومك" : "Good afternoon";
  return isArabic ? "مساء الخير" : "Good evening";
}

export function DashboardView() {
  const { t, lang } = useLanguage();
  const { user, nursery } = useNurseryBranding();
  const { data: stats, loading, error, reload } = useAsync(() => dashboardService.getStats());

  const isArabic = lang === "ar";
  const firstName = user?.name?.trim().split(/\s+/)[0] ?? "";
  const nurseryName = nursery?.name || t.appName;

  const roleLabel = user?.role
    ? (t.roles[user.role as keyof typeof t.roles] ??
       t.roles[user.role.toLowerCase() as keyof typeof t.roles] ??
       user.role)
    : "";

  const todayFormatted = new Intl.DateTimeFormat(isArabic ? "ar-JO" : "en-US", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="space-y-6">
      {/* بطاقة الترحيب والتعريف السريع */}
      <section className="relative overflow-hidden rounded-2xl border border-line bg-white p-6 shadow-sm">
        {/* لمسة جمالية خفيفة بلون الحضانة في الخلفية */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-e-12 -top-12 size-48 rounded-full bg-primary-soft opacity-70 blur-2xl"
        />

        <div className="relative flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="space-y-2">
            {/* شارة الدور واسم الحضانة */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary">
                <Sparkles className="size-3.5" />
                {nurseryName}
              </span>
              {roleLabel && (
                <span className="rounded-full border border-line bg-page px-3 py-1 text-xs font-semibold text-muted">
                  {roleLabel}
                </span>
              )}
            </div>

            {/* التحية الشخصية للمستخدم */}
            <h1 className="text-2xl font-bold text-ink sm:text-3xl">
              {getGreeting(isArabic)}
              {firstName ? (isArabic ? `، ${firstName}` : `, ${firstName}`) : ""} 👋
            </h1>

            {/* وصف مختصر للصفحة */}
            <p className="max-w-2xl text-sm text-muted sm:text-base">
              {isArabic
                ? `إليك ملخص اليوم لسير العمل، حضور الأطفال، والتقارير اليومية في ${nurseryName}.`
                : `Here is your daily overview of operations, children's attendance, and reports at ${nurseryName}.`}
            </p>
          </div>

          {/* التاريخ ووقت آخر مزامنة */}
          <div className="flex flex-wrap items-center gap-3 self-start lg:flex-col lg:items-end lg:self-center">
            <div className="inline-flex items-center gap-2 rounded-xl border border-line bg-page px-3.5 py-2 text-sm font-medium text-ink">
              <CalendarDays className="size-4 text-primary" />
              <span>{todayFormatted}</span>
            </div>

            {stats && (
              <div className="inline-flex items-center gap-2 px-1 text-xs text-muted">
                <span className="size-2 rounded-full bg-present" />
                <Clock className="size-3.5" />
                <span>
                  {t.common.lastUpdated} {formatTime(stats.updatedAt, lang)}
                </span>
              </div>
            )}
          </div>
        </div>
      </section>

      {loading || error || !stats ? (
        <LoadingBox error={error} onRetry={reload} />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label={t.dashboard.stats.totalChildren}
            value={formatNumber(stats.totalChildren, lang)}
            change={stats.totalChildrenChange}
            icon={Users}
            iconBg="bg-stat-blue"
          />
          <StatCard
            label={t.dashboard.stats.activeSubscriptions}
            value={formatNumber(stats.activeSubscriptions, lang)}
            change={stats.activeSubscriptionsChange}
            icon={CreditCard}
            iconBg="bg-stat-teal"
          />
          <StatCard
            label={t.dashboard.stats.reportsToday}
            value={`${formatNumber(stats.reportsSentToday, lang)}/${formatNumber(stats.totalChildren, lang)}`}
            change={stats.reportsChange}
            icon={FileText}
            iconBg="bg-stat-orange"
          />
          <StatCard
            label={t.dashboard.stats.monthlyRevenue}
            value={formatNumber(stats.monthlyRevenue, lang)}
            change={stats.monthlyRevenueChange}
            icon={DollarSign}
            iconBg="bg-stat-purple"
          />
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RevenueChart />
        </div>
        <AttendanceChart />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RecentActivities />
        </div>
        <QuickActions />
      </div>
    </div>
  );
}