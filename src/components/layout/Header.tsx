"use client";

import { useEffect, useState } from "react";
import NextImage from "next/image";
import { Globe, Smile } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useNurseryBranding } from "@/components/providers/NurseryBrandingProvider";
import { GlobalSearch } from "./GlobalSearch";
import { NotificationBell } from "./NotificationBell";

interface HeaderProps {
  onMenuClick: () => void;
  desktopCollapsed: boolean;
  onToggleDesktop: () => void;
}

function initials(name: string) {
  if (/[\u0600-\u06FF]/.test(name)) return name.trim()[0] ?? "";
  const parts = name.trim().split(/\s+/);
  if (parts.length > 1) return (parts[0][0] + parts[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function MenuLinesIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h8" />
    </svg>
  );
}

export function Header({
  onMenuClick,
  desktopCollapsed,
  onToggleDesktop,
}: HeaderProps) {
  const { t, toggleLanguage } = useLanguage();
  const { user, nursery, logoUrl } = useNurseryBranding();
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const [ngrokBlobUrl, setNgrokBlobUrl] = useState<{ source: string; blob: string } | null>(null);

  const isArabic = /[\u0600-\u06FF]/.test(t.nav.logout);
  const isNgrok = Boolean(logoUrl && logoUrl.includes("ngrok"));

  useEffect(() => {
    if (!logoUrl || !isNgrok) return;

    let active = true;
    let objectUrl: string | null = null;

    fetch(logoUrl, {
      headers: { "ngrok-skip-browser-warning": "true" },
    })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load logo");
        return res.blob();
      })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setNgrokBlobUrl({ source: logoUrl, blob: objectUrl });
      })
      .catch(() => {
        if (active) setFailedUrl(logoUrl);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [logoUrl, isNgrok]);

  const resolvedLogoSrc = !logoUrl
    ? null
    : isNgrok
      ? ngrokBlobUrl?.source === logoUrl
        ? ngrokBlobUrl.blob
        : null
      : logoUrl;

  const showLogo = Boolean(resolvedLogoSrc && failedUrl !== logoUrl);
  const nurseryName = nursery?.name || t.appName;
  const roleLabel = user?.role
    ? (t.roles[user.role as keyof typeof t.roles] ??
       t.roles[user.role.toLowerCase() as keyof typeof t.roles] ??
       user.role)
    : "";

  const toggleLabel = desktopCollapsed
    ? isArabic
      ? "توسيع القائمة الجانبية"
      : "Expand sidebar"
    : isArabic
      ? "طي القائمة الجانبية"
      : "Collapse sidebar";

  return (
    <header className="sticky top-0 z-50 flex h-16 items-center gap-3 border-b border-line bg-white px-4 lg:px-6">
      {/* شعار واسم الحضانة + زر التحكم بالقائمة الجانبية */}
      <div className="flex min-w-0 items-center gap-2.5">
        {showLogo && resolvedLogoSrc ? (
          <NextImage
            src={resolvedLogoSrc}
            alt={nurseryName}
            width={40}
            height={40}
            unoptimized
            onError={() => setFailedUrl(logoUrl)}
            className="size-10 shrink-0 rounded-xl border border-line object-cover"
          />
        ) : (
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Smile className="size-6" />
          </span>
        )}
        <span
          className="max-w-44 truncate text-xl font-bold text-primary lg:max-w-52"
          title={nurseryName}
        >
          {nurseryName}
        </span>

        {/* زر طي/توسيع القائمة الجانبية على الديسكتوب */}
        <button
          type="button"
          onClick={onToggleDesktop}
          aria-label={toggleLabel}
          aria-expanded={!desktopCollapsed}
          title={toggleLabel}
          className="ms-1 hidden size-9 shrink-0 items-center justify-center rounded-lg text-ink transition-colors duration-200 hover:bg-page hover:text-primary active:scale-95 lg:inline-flex"
        >
          <MenuLinesIcon className="size-5 rtl:-scale-x-100" />
        </button>

        {/* زر فتح القائمة على الموبايل */}
        <button
          type="button"
          onClick={onMenuClick}
          aria-label={t.common.openMenu}
          className="ms-1 inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-ink transition-colors duration-200 hover:bg-page hover:text-primary active:scale-95 lg:hidden"
        >
          <MenuLinesIcon className="size-5 rtl:-scale-x-100" />
        </button>
      </div>

      {/* حقل البحث مع القائمة المنسدلة */}
      <GlobalSearch />

      <div className="flex-1" />

      {/* زر تبديل اللغة البسيط */}
      <button
        type="button"
        onClick={toggleLanguage}
        aria-label={t.common.switchLanguage}
        className="group inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-page px-3.5 text-sm font-semibold text-ink transition-all duration-200 hover:border-primary/40 hover:bg-primary-soft/40 hover:text-primary active:scale-95"
      >
        <Globe
          className="size-4 text-muted transition-all duration-300 group-hover:rotate-45 group-hover:text-primary"
          strokeWidth={2}
        />
        <span>{t.common.switchLanguage}</span>
      </button>

      <NotificationBell />

      {user && (
        <div className="hidden items-center gap-3 border-s border-line ps-4 sm:flex">
          <div className="text-start leading-tight">
            <p className="font-bold">{roleLabel}</p>
            <p className="text-sm text-muted">{user.name}</p>
          </div>
          <span className="flex size-11 items-center justify-center rounded-full bg-primary-soft font-bold text-primary">
            {initials(user.name)}
          </span>
        </div>
      )}
    </header>
  );
}
