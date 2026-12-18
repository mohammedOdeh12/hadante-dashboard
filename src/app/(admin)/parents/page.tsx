import type { Metadata } from "next";
import { ParentsView } from "@/components/parents/ParentsView";

export const metadata: Metadata = { title: "إدارة أولياء الأمور | Parents" };

export default function ParentsPage() {
  return <ParentsView />;
}