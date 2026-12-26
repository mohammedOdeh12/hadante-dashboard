"use client";

import { useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { useLanguage } from "@/i18n/LanguageProvider";
import { formatMonth, formatNumber } from "@/i18n/format";
import { useAsync } from "@/hooks/useAsync";
import { dashboardService } from "@/services/dashboard.service";
import { SelectDropdown, type SelectOption } from "@/components/ui/SelectDropdown";
import { Card } from "./Card";
import { LoadingBox } from "./LoadingBox";

export function RevenueChart() {
  const { t, lang } = useLanguage();
  const [months, setMonths] = useState(6);
  const { data, loading, error, reload } = useAsync(
    () => dashboardService.getRevenue(months),
    [months],
  );

  const monthOptions = useMemo<SelectOption[]>(
    () => [
      { value: "6", label: t.dashboard.revenue.last6Months },
      { value: "12", label: t.dashboard.revenue.last12Months },
    ],
    [t.dashboard.revenue.last6Months, t.dashboard.revenue.last12Months],
  );

  const chartData = (data ?? []).map((p) => ({
    label: formatMonth(p.month, lang),
    amount: p.amount,
  }));

  return (
    <Card
      title={t.dashboard.revenue.title}
      action={
        <SelectDropdown
          value={String(months)}
          onChange={(val) => setMonths(Number(val))}
          options={monthOptions}
          className="min-w-40"
          triggerClassName="h-10 bg-white text-sm font-semibold"
        />
      }
    >
      <div dir="ltr" className="h-80">
        {loading || error ? (
          <LoadingBox error={error} onRetry={reload} />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-chart-revenue)" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="var(--color-chart-revenue)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#eef0f3" />
              <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "#9ca3af", fontSize: 12 }} dy={8} />
              <YAxis tickLine={false} axisLine={false} tick={{ fill: "#9ca3af", fontSize: 12 }} width={56} />
              <Tooltip
                formatter={(value) => [formatNumber(Number(value), lang), t.dashboard.revenue.amount]}
              />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="var(--color-chart-revenue)"
                strokeWidth={3}
                fill="url(#revenueFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
}
