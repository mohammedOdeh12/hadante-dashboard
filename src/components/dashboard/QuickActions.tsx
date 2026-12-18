"use client";

import NextLink from "next/link";
import { CreditCard, FileText, UserPlus } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";

export function QuickActions() {
  const { t } = useLanguage();

  const actions = [
    { href: "/children", label: t.dashboard.quickActions.registerChild, icon: UserPlus, color: "text-stat-teal" },
    { href: "/daily-reports", label: t.dashboard.quickActions.createGroupReport, icon: FileText, color: "text-excused" },
    { href: "/subscriptions", label: t.dashboard.quickActions.reviewPayments, icon: CreditCard, color: "text-stat-blue" },
  ];

  return (
    <section className="relative overflow-hidden rounded-2xl bg-primary-dark p-6 text-white shadow-sm">
      <span className="pointer-events-none absolute -inset-s-10 -top-10 size-40 rounded-full bg-white/5" />
      <span className="pointer-events-none absolute -bottom-16 -inset-e-10 size-48 rounded-full bg-white/5" />

      <h2 className="relative mb-5 text-xl font-bold">{t.dashboard.quickActions.title}</h2>
      <div className="relative space-y-3">
        {actions.map(({ href, label, icon: Icon, color }) => (
          <NextLink
            key={href}
            href={href}
            className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3 transition-colors hover:bg-white/20"
          >
            <Icon className={`size-5 ${color}`} />
            <span>{label}</span>
          </NextLink>
        ))}
      </div>
    </section>
  );
}