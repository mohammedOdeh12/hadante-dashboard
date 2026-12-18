import type { Metadata } from "next";
import { DailyReportsView } from "@/components/daily-reports/DailyReportsView";

export const metadata: Metadata = { title: "التقارير اليومية | Daily Reports" };

export default function DailyReportsPage() {
  return <DailyReportsView />;
}