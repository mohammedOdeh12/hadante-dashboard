import type { Metadata } from "next";
import { ChildrenView } from "@/components/children/ChildrenView";

export const metadata: Metadata = { title: "إدارة الأطفال | Children" };

export default function ChildrenPage() {
  return <ChildrenView />;
}