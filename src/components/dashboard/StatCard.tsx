import { TrendingUp, type LucideIcon } from "lucide-react";

interface StatCardProps {
  label: string;
  value: string;
  change: number;
  icon: LucideIcon;
  iconBg: string;
}

export function StatCard({ label, value, change, icon: Icon, iconBg }: StatCardProps) {
  return (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-6 shadow-sm">
      <div className="space-y-2">
        <p className="text-sm text-muted">{label}</p>
        <p className="text-3xl font-bold">{value}</p>
        <span
          dir="ltr"
          className="inline-flex items-center gap-1 rounded-md bg-primary-soft px-2 py-0.5 text-xs font-semibold text-primary"
        >
          {change >= 0 ? "+" : ""}
          {change}%
          <TrendingUp className="size-4" />
        </span>
      </div>
      <span
        className={`flex size-16 shrink-0 items-center justify-center rounded-2xl text-white shadow-md ${iconBg}`}
      >
        <Icon className="size-7" />
      </span>
    </div>
  );
}