import type { Metadata } from "next";
import { SubscriptionsView } from "@/components/subscriptions/SubscriptionsView";

export const metadata: Metadata = { title: "إدارة الاشتراكات | Subscriptions" };

export default function SubscriptionsPage() {
  return <SubscriptionsView />;
}