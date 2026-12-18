"use client";

import { useEffect, useRef, useState } from "react";
import NextLink from "next/link";
import { Bell, Check, Loader2, RefreshCw } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { notificationsService } from "@/services/notifications.service";
import {
  NOTIFICATIONS_UPDATED_EVENT,
  emitNotificationsUpdated,
  formatNotificationDate,
  getNotificationTypeMeta,
  getRecipientDisplay,
} from "@/components/notifications/notificationHelpers";

export function NotificationBell() {
  const { lang, t } = useLanguage();
  const isArabic = lang === "ar";

  const [open, setOpen] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const notificationsQuery = useAsync(() => notificationsService.list(), []);
  const reload = notificationsQuery.reload;

  const notifications = notificationsQuery.data ?? [];
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const recent = notifications.slice(0, 6);

  // تحديث الجرس تلقائياً عند إضافة/تعديل/حذف/قراءة إشعار من أي مكان
  useEffect(() => {
    function handleUpdated() {
      reload();
    }
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);
    return () => window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, handleUpdated);
  }, [reload]);

  // إغلاق القائمة عند النقر خارجها أو ضغط Escape
  useEffect(() => {
    if (!open) return;

    function handleMouseDown(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handleMouseDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleToggle() {
    const next = !open;
    setOpen(next);
    setActionError(null);
    if (next) {
      reload();
    }
  }

  async function handleMarkAsRead(id: string) {
    setMarkingId(id);
    setActionError(null);
    try {
      await notificationsService.markAsRead(id);
      emitNotificationsUpdated();
    } catch (err) {
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر تحديث حالة الإشعار"
            : "Failed to mark notification as read"
      );
    } finally {
      setMarkingId(null);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={handleToggle}
        aria-label={t.common.notifications}
        aria-expanded={open}
        className={`relative rounded-xl p-2 transition-colors ${
          open ? "bg-primary-soft text-primary" : "text-muted hover:bg-page hover:text-ink"
        }`}
      >
        <Bell className="size-6" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 inset-e-0.5 flex min-w-5 items-center justify-center rounded-full bg-absent px-1 text-[10px] font-bold leading-5 text-white ring-2 ring-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute top-full inset-e-0 z-50 mt-2 w-80 overflow-hidden rounded-2xl border border-line bg-white shadow-xl sm:w-96">
          {/* رأس القائمة */}
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-ink">
                {isArabic ? "الإشعارات" : "Notifications"}
              </h3>
              {unreadCount > 0 && (
                <span className="rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-bold text-absent">
                  {unreadCount} {isArabic ? "غير مقروء" : "unread"}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => reload()}
              disabled={notificationsQuery.loading}
              aria-label={isArabic ? "تحديث" : "Refresh"}
              className="rounded-lg p-1.5 text-muted transition-colors hover:bg-page hover:text-ink disabled:opacity-50"
            >
              <RefreshCw
                className={`size-4 ${notificationsQuery.loading ? "animate-spin" : ""}`}
              />
            </button>
          </div>

          {actionError && (
            <div className="border-b border-line bg-red-50 px-4 py-2 text-xs font-medium text-absent">
              {actionError}
            </div>
          )}

          {/* المحتوى */}
          <div className="max-h-96 overflow-y-auto">
            {notificationsQuery.error ? (
              <div className="p-6 text-center text-xs text-muted">
                <p className="font-medium text-absent">
                  {isArabic ? "تعذر تحميل الإشعارات" : "Failed to load notifications"}
                </p>
                <button
                  type="button"
                  onClick={() => reload()}
                  className="mt-2 font-bold text-primary underline"
                >
                  {isArabic ? "إعادة المحاولة" : "Retry"}
                </button>
              </div>
            ) : !notificationsQuery.data && notificationsQuery.loading ? (
              <div className="flex items-center justify-center gap-2 p-8 text-xs text-muted">
                <Loader2 className="size-4 animate-spin text-primary" />
                <span>{isArabic ? "جاري التحميل..." : "Loading..."}</span>
              </div>
            ) : recent.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted">
                {isArabic ? "لا توجد إشعارات حالياً" : "No notifications yet"}
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {recent.map((item) => {
                  const typeMeta = getNotificationTypeMeta(item.type);
                  const TypeIcon = typeMeta.icon;
                  return (
                    <li
                      key={item.id}
                      className={`flex items-start gap-3 px-4 py-3 transition-colors hover:bg-page/70 ${
                        !item.isRead ? "bg-primary-soft/25" : ""
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl ${typeMeta.iconClasses}`}
                      >
                        <TypeIcon className="size-4" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-xs font-bold text-ink">{item.title}</p>
                          {!item.isRead && (
                            <span className="mt-1 size-2 shrink-0 rounded-full bg-primary" />
                          )}
                        </div>
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted">{item.body}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                          <span className="font-semibold text-ink/80">
                            {getRecipientDisplay(item, isArabic)}
                          </span>
                          <span>• {formatNotificationDate(item.createdAt, isArabic)}</span>
                        </div>
                      </div>

                      {!item.isRead && (
                        <button
                          type="button"
                          onClick={() => handleMarkAsRead(item.id)}
                          disabled={markingId === item.id}
                          title={isArabic ? "تحديد كمقروء" : "Mark as read"}
                          className="mt-0.5 shrink-0 rounded-lg p-1.5 text-muted transition-colors hover:bg-emerald-50 hover:text-present disabled:opacity-50"
                        >
                          {markingId === item.id ? (
                            <Loader2 className="size-4 animate-spin" />
                          ) : (
                            <Check className="size-4" />
                          )}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* التذييل */}
          <div className="border-t border-line bg-page/50 p-2.5">
            <NextLink
              href="/notifications"
              onClick={() => setOpen(false)}
              className="flex h-9 w-full items-center justify-center rounded-xl bg-white text-xs font-bold text-primary shadow-sm ring-1 ring-line transition-colors hover:bg-primary-soft/40"
            >
              {isArabic ? "عرض وإدارة جميع الإشعارات" : "View & manage all notifications"}
            </NextLink>
          </div>
        </div>
      )}
    </div>
  );
}
