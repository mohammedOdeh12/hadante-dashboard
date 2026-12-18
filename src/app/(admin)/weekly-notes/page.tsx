import type { Metadata } from "next";
import { WeeklyNotesView } from "@/components/weekly-notes/WeeklyNotesView";

export const metadata: Metadata = { title: "الملاحظات الأسبوعية | Weekly Notes" };

export default function WeeklyNotesPage() {
  return <WeeklyNotesView />;
}