"use client";

import { useState } from "react";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { authService } from "@/services/auth.service";
import { navItems } from "./navItems";

interface SidebarProps {
  mobileOpen: boolean;
  desktopCollapsed: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  mobileOpen,
  desktopCollapsed,
  onCloseMobile,
}: SidebarProps) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const router = useRouter();

  const [logoutOpen, setLogoutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isArabic = /[\u0600-\u06FF]/.test(t.nav.logout);

  async function handleConfirmLogout() {
    setLoggingOut(true);
    try {
      await authService.logout();
      setLogoutOpen(false);
      router.replace("/login");
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <>
      {/* خلفية الموبايل بتلاشي ناعم عند الفتح والإغلاق */}
      <div
        onClick={onCloseMobile}
        aria-hidden="true"
        className={`fixed inset-0 z-30 bg-black/30 backdrop-blur-[1px] transition-opacity duration-300 ease-out lg:hidden ${
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        className={`fixed inset-y-0 inset-s-0 z-40 flex w-64 shrink-0 flex-col border-e border-line bg-white pt-16 transition-[width,transform] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] lg:sticky lg:top-16 lg:z-10 lg:h-[calc(100vh-4rem)] lg:translate-x-0 lg:pt-0 ${
          mobileOpen
            ? "max-lg:translate-x-0 max-lg:shadow-xl"
            : "max-lg:ltr:-translate-x-full max-lg:rtl:translate-x-full"
        } ${desktopCollapsed ? "lg:w-20" : "lg:w-64"}`}
      >
        {/* زر الإغلاق للموبايل */}
        <div className="flex items-center justify-end border-b border-line px-3 py-2 lg:hidden">
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close menu"
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-page hover:text-ink"
          >
            <X className="size-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1.5 overflow-y-auto overflow-x-hidden p-3">
          {navItems.map(({ href, labelKey, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <NextLink
                key={href}
                href={href}
                onClick={onCloseMobile}
                title={desktopCollapsed ? t.nav[labelKey] : undefined}
                className={`group flex items-center rounded-xl py-3 text-base transition-all duration-200 ${
                  desktopCollapsed ? "lg:justify-center lg:px-2" : "gap-3 px-4"
                } ${
                  active
                    ? "bg-primary-soft font-semibold text-primary"
                    : "text-ink hover:bg-page"
                }`}
              >
                <Icon
                  className="size-6 shrink-0 transition-transform duration-200 group-hover:scale-105"
                  strokeWidth={1.75}
                />
                <span
                  className={`truncate whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    desktopCollapsed
                      ? "lg:max-w-0 lg:opacity-0"
                      : "lg:max-w-45 lg:opacity-100"
                  }`}
                >
                  {t.nav[labelKey]}
                </span>
              </NextLink>
            );
          })}
        </nav>

        <div className="border-t border-line p-3">
          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            title={desktopCollapsed ? t.nav.logout : undefined}
            className={`group flex w-full items-center rounded-xl py-3 text-base text-absent transition-all duration-200 hover:bg-red-50 ${
              desktopCollapsed ? "lg:justify-center lg:px-2" : "gap-3 px-4"
            }`}
          >
            <LogOut
              className="size-6 shrink-0 transition-transform duration-200 group-hover:scale-105 rtl:rotate-180"
              strokeWidth={1.75}
            />
            <span
              className={`truncate whitespace-nowrap transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                desktopCollapsed
                  ? "lg:max-w-0 lg:opacity-0"
                  : "lg:max-w-45 lg:opacity-100"
              }`}
            >
              {t.nav.logout}
            </span>
          </button>
        </div>
      </aside>

      {/* نافذة تأكيد تسجيل الخروج */}
      <ConfirmDialog
        open={logoutOpen}
        variant="danger"
        icon={<LogOut className="size-6 rtl:rotate-180" strokeWidth={2} />}
        title={isArabic ? "تأكيد تسجيل الخروج" : "Confirm Logout"}
        description={
          isArabic
            ? "هل أنت متأكد أنك تريد تسجيل الخروج من لوحة التحكم؟"
            : "Are you sure you want to log out of the dashboard?"
        }
        confirmLabel={t.nav.logout}
        cancelLabel={isArabic ? "إلغاء" : "Cancel"}
        loading={loggingOut}
        onConfirm={handleConfirmLogout}
        onCancel={() => setLogoutOpen(false)}
      />
    </>
  );
}
