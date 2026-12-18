import type { Metadata } from "next";
import { ScheduleView } from "@/components/schedule/ScheduleView";

export const metadata: Metadata = { title: "البرنامج والجدول | Program & Schedule" };

export default function SchedulePage() {
  return <ScheduleView />;
}