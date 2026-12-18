import type { Metadata } from "next";
import { ClassesView } from "@/components/classes/ClassesView";

export const metadata: Metadata = { title: "إدارة الصفوف | Classes" };

export default function ClassesPage() {
  return <ClassesView />;
}