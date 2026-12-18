"use client";

import { useMemo, useState } from "react";
import {
  Bell,
  BellRing,
  Check,
  CheckCheck,
  Clock,
  Eye,
  Pencil,
  Plus,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { useDebounce } from "@/hooks/useDebounce";
import { notificationsService } from "@/services/notifications.service";
import type {
  NotificationRecipientType,
  NotificationType,
  NurseryNotification,
} from "@/types";
import { LoadingBox } from "@/components/dashboard/LoadingBox";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchInput } from "@/components/ui/SearchInput";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { NotificationFormModal } from "./NotificationFormModal";
import {
  NOTIFICATION_TYPE_VALUES,
  emitNotificationsUpdated,
  formatNotificationDate,
  getNotificationTypeMeta,
  getRecipientDisplay,
  getRecipientTypeMeta,
} from "./notificationHelpers";

export function NotificationsView() {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [recipientFilter, setRecipientFilter] = useState("");
  const [parentFilter, setParentFilter] = useState("");
  const [readFilter, setReadFilter] = useState("");
  const debouncedSearch = useDebounce(search);

  const [formModal, setFormModal] = useState<{
    open: boolean;
    notification: NurseryNotification | null;
  }>({ open: false, notification: null });

  const [notificationToView, setNotificationToView] =
    useState<NurseryNotification | null>(null);
  const [notificationToDelete, setNotificationToDelete] =
    useState<NurseryNotification | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [markingId, setMarkingId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const parentsQuery = useAsync(() => notificationsService.listParents(), []);

  const notificationsQuery = useAsync(
    () =>
      notificationsService.list({
        search: debouncedSearch,
        type: (typeFilter || undefined) as NotificationType | undefined,
        recipientType: (recipientFilter || undefined) as
          | NotificationRecipientType
          | undefined,
        parentId: recipientFilter === "parent" && parentFilter ? parentFilter : undefined,
        isRead: readFilter === "true" ? true : readFilter === "false" ? false : undefined,
      }),
    [debouncedSearch, typeFilter, recipientFilter, parentFilter, readFilter]
  );

  const notifications = notificationsQuery.data ?? [];

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const readCount = notifications.filter((n) => n.isRead).length;
  const allParentsCount = notifications.filter(
    (n) => n.recipientType === "all_parents"
  ).length;

  const typeOptions = useMemo(
    () => [
      { value: "", label: isArabic ? "جميع التصنيفات" : "All types" },
      ...NOTIFICATION_TYPE_VALUES.map((val) => {
        const meta = getNotificationTypeMeta(val);
        return { value: val, label: isArabic ? meta.labelAr : meta.labelEn };
      }),
    ],
    [isArabic]
  );

  const recipientOptions = useMemo(
    () => [
      { value: "", label: isArabic ? "جميع الفئات" : "All recipients" },
      { value: "all_parents", label: isArabic ? "جميع الأهالي" : "All Parents" },
      { value: "parent", label: isArabic ? "ولي أمر محدد" : "Specific Parent" },
      { value: "child", label: isArabic ? "طفل محدد" : "Specific Child" },
    ],
    [isArabic]
  );

  const parentOptions = useMemo(
    () => [
      { value: "", label: isArabic ? "جميع أولياء الأمور" : "All parents" },
      ...(parentsQuery.data ?? []).map((p) => ({
        value: p.id,
        label: p.name,
      })),
    ],
    [parentsQuery.data, isArabic]
  );

  const readOptions = useMemo(
    () => [
      { value: "", label: isArabic ? "الكل (الحالة)" : "All statuses" },
      { value: "false", label: isArabic ? "غير مقروء" : "Unread" },
      { value: "true", label: isArabic ? "مقروء" : "Read" },
    ],
    [isArabic]
  );

  async function handleMarkAsRead(item: NurseryNotification) {
    setMarkingId(item.id);
    setActionError(null);
    try {
      const updated = await notificationsService.markAsRead(item.id);
      if (notificationToView?.id === updated.id) {
        setNotificationToView(updated);
      }
      notificationsQuery.reload();
      emitNotificationsUpdated();
    } catch (err) {
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر تحديد الإشعار كمقروء"
            : "Failed to mark notification as read"
      );
    } finally {
      setMarkingId(null);
    }
  }

  async function handleMarkAllParentRead() {
    if (!parentFilter) return;
    setMarkingAll(true);
    setActionError(null);
    try {
      await notificationsService.markAllParentAsRead(parentFilter);
      notificationsQuery.reload();
      emitNotificationsUpdated();
    } catch (err) {
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر تحديد إشعارات ولي الأمر كمقروءة"
            : "Failed to mark parent notifications as read"
      );
    } finally {
      setMarkingAll(false);
    }
  }

  async function handleConfirmDelete() {
    if (!notificationToDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await notificationsService.remove(notificationToDelete.id);
      if (notificationToView?.id === notificationToDelete.id) {
        setNotificationToView(null);
      }
      setNotificationToDelete(null);
      notificationsQuery.reload();
      emitNotificationsUpdated();
    } catch (err) {
      setNotificationToDelete(null);
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر حذف الإشعار"
            : "Failed to delete notification"
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* العنوان والزر الرئيسي */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            {isArabic ? "الإشعارات" : "Notifications"}
          </h1>
          <p className="mt-1 text-muted">
            {isArabic
              ? "إرسال ومتابعة الإشعارات لأولياء الأمور أو لطفل محدد أو لجميع الأهالي"
              : "Send and track notifications for parents, specific children, or all parents"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormModal({ open: true, notification: null })}
          className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-lg font-bold text-white shadow-md transition-colors hover:bg-primary/90 active:scale-95"
        >
          {isArabic ? "إرسال إشعار" : "Send Notification"}
                    <Plus className="size-5" />

        </button>
      </div>

      {/* بطاقات الملخص */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Bell className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "إجمالي الإشعارات" : "Total Notifications"}
            </p>
            <p className="text-2xl font-bold text-ink">{notifications.length}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-red-50 text-absent">
            <BellRing className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">{isArabic ? "غير مقروء" : "Unread"}</p>
            <p className="text-2xl font-bold text-ink">{unreadCount}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-present">
            <CheckCheck className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">{isArabic ? "مقروء" : "Read"}</p>
            <p className="text-2xl font-bold text-ink">{readCount}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-stat-orange">
            <Users className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "موجهة لجميع الأهالي" : "All Parents"}
            </p>
            <p className="text-2xl font-bold text-ink">{allParentsCount}</p>
          </div>
        </div>
      </div>

      {actionError && (
        <div className="flex items-center justify-between rounded-xl border border-absent/30 bg-red-50 px-4 py-3 text-sm font-medium text-absent">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="font-bold underline"
          >
            {isArabic ? "إغلاق" : "Dismiss"}
          </button>
        </div>
      )}

      {/* شريط البحث والفلترة */}
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={
              isArabic
                ? "ابحث بالعنوان، نص الإشعار، ولي الأمر، أو الطفل..."
                : "Search by title, message, parent, or child..."
            }
            className="min-w-60 flex-1 lg:max-w-md"
          />

          <SelectDropdown
            value={typeFilter}
            onChange={setTypeFilter}
            options={typeOptions}
            className="min-w-44"
            triggerClassName="h-12 bg-white font-semibold"
          />

          <SelectDropdown
            value={recipientFilter}
            onChange={(val) => {
              setRecipientFilter(val);
              if (val !== "parent") setParentFilter("");
            }}
            options={recipientOptions}
            className="min-w-40"
            triggerClassName="h-12 bg-white font-semibold"
          />

          {recipientFilter === "parent" && (
            <SelectDropdown
              value={parentFilter}
              onChange={setParentFilter}
              options={parentOptions}
              className="min-w-44"
              triggerClassName="h-12 bg-white font-semibold"
            />
          )}

          <SelectDropdown
            value={readFilter}
            onChange={setReadFilter}
            options={readOptions}
            className="min-w-36"
            triggerClassName="h-12 bg-white font-semibold"
          />

          {recipientFilter === "parent" && parentFilter && unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllParentRead}
              disabled={markingAll}
              className="inline-flex h-12 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-xs font-bold text-present transition-colors hover:bg-emerald-100 disabled:opacity-60"
            >
              <CheckCheck className="size-4" />
              {isArabic ? "تحديد إشعاراته كمقروءة" : "Mark all read"}
            </button>
          )}
        </div>
      </div>

      {/* الجدول */}
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        {notificationsQuery.error || !notificationsQuery.data ? (
          <LoadingBox
            error={notificationsQuery.error}
            onRetry={notificationsQuery.reload}
          />
        ) : notificationsQuery.data.length === 0 ? (
          <p className="py-16 text-center text-muted">
            {isArabic ? "لا توجد إشعارات مطابقة" : "No notifications found"}
          </p>
        ) : (
          <div
            className={`overflow-x-auto ${
              notificationsQuery.loading
                ? "opacity-60 transition-opacity"
                : "transition-opacity"
            }`}
          >
            <table className="w-full min-w-250 text-start">
              <thead className="bg-page text-sm text-muted">
                <tr>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "الإشعار" : "Notification"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "التصنيف" : "Type"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "المستلم" : "Recipient"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "الحالة" : "Status"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "التاريخ" : "Date"}
                  </th>
                  <th className="px-6 py-4 text-end font-semibold">
                    {isArabic ? "إجراءات" : "Actions"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {notificationsQuery.data.map((item) => {
                  const typeMeta = getNotificationTypeMeta(item.type);
                  const recipientMeta = getRecipientTypeMeta(item.recipientType);
                  const TypeIcon = typeMeta.icon;

                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors hover:bg-page/60 ${
                        !item.isRead ? "bg-primary-soft/15" : ""
                      }`}
                    >
                      <td className="max-w-sm px-6 py-4">
                        <div className="flex items-start gap-3">
                          <span
                            className={`mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-xl ${typeMeta.iconClasses}`}
                          >
                            <TypeIcon className="size-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-ink">{item.title}</p>
                            <p className="mt-0.5 truncate text-xs text-muted">
                              {item.body}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${typeMeta.badgeClasses}`}
                        >
                          {isArabic ? typeMeta.labelAr : typeMeta.labelEn}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-xs">
                        <span
                          className={`inline-flex items-center rounded-full px-2 py-0.5 font-bold ${recipientMeta.badgeClasses}`}
                        >
                          {isArabic ? recipientMeta.labelAr : recipientMeta.labelEn}
                        </span>
                        {item.recipientType !== "all_parents" && (
                          <p className="mt-1 font-semibold text-ink">
                            {getRecipientDisplay(item, isArabic)}
                          </p>
                        )}
                      </td>

                      <td className="px-6 py-4 text-xs">
                        {item.isRead ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-bold text-present">
                            <CheckCheck className="size-3.5" />
                            {isArabic ? "مقروء" : "Read"}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-1 font-bold text-absent">
                            <BellRing className="size-3.5" />
                            {isArabic ? "غير مقروء" : "Unread"}
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="size-3.5" />
                          {formatNotificationDate(item.createdAt, isArabic)}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-end">
                        <div className="inline-flex items-center gap-1 text-muted">
                          {!item.isRead && (
                            <button
                              type="button"
                              onClick={() => handleMarkAsRead(item)}
                              disabled={markingId === item.id}
                              title={isArabic ? "تحديد كمقروء" : "Mark as read"}
                              className="rounded-lg p-2 text-present transition-colors hover:bg-emerald-50 disabled:opacity-50"
                            >
                              <Check className="size-4" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setNotificationToView(item)}
                            title={isArabic ? "عرض التفاصيل" : "View Details"}
                            className="rounded-lg p-2 transition-colors hover:bg-page hover:text-ink"
                          >
                            <Eye className="size-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setFormModal({ open: true, notification: item })
                            }
                            title={isArabic ? "تعديل" : "Edit"}
                            className="rounded-lg p-2 transition-colors hover:bg-page hover:text-ink"
                          >
                            <Pencil className="size-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setNotificationToDelete(item)}
                            title={isArabic ? "حذف" : "Delete"}
                            className="rounded-lg p-2 transition-colors hover:bg-red-50 hover:text-absent"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* مودال الإضافة والتعديل */}
      <NotificationFormModal
        open={formModal.open}
        notification={formModal.notification}
        onClose={() => setFormModal({ open: false, notification: null })}
        onSaved={() => {
          setFormModal({ open: false, notification: null });
          notificationsQuery.reload();
        }}
      />

      {/* مودال تفاصيل الإشعار */}
      {notificationToView && (() => {
        const typeMeta = getNotificationTypeMeta(notificationToView.type);
        const recipientMeta = getRecipientTypeMeta(notificationToView.recipientType);
        const TypeIcon = typeMeta.icon;
        return (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-100 flex items-center justify-center p-4"
          >
            <div
              onClick={() => setNotificationToView(null)}
              aria-hidden="true"
              className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
            />

            <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl">
              <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
                <div className="flex items-center gap-3">
                  <span
                    className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${typeMeta.iconClasses}`}
                  >
                    <TypeIcon className="size-5" />
                  </span>
                  <div>
                    <h2 className="text-lg font-bold text-ink">
                      {notificationToView.title}
                    </h2>
                    <span
                      className={`mt-1 inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${typeMeta.badgeClasses}`}
                    >
                      {isArabic ? typeMeta.labelAr : typeMeta.labelEn}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setNotificationToView(null)}
                  aria-label="Close"
                  className="rounded-lg p-1.5 text-muted hover:bg-page hover:text-ink"
                >
                  <X className="size-5" />
                </button>
              </div>

              <div className="mt-4 space-y-3 text-sm">
                <div className="rounded-xl bg-page p-4">
                  <p className="whitespace-pre-line leading-relaxed text-ink">
                    {notificationToView.body}
                  </p>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-line p-3">
                    <p className="text-xs text-muted">
                      {isArabic ? "الفئة المستهدفة" : "Recipient"}
                    </p>
                    <p className="mt-1 font-bold text-ink">
                      {isArabic ? recipientMeta.labelAr : recipientMeta.labelEn}
                    </p>
                    {notificationToView.recipientType !== "all_parents" && (
                      <p className="mt-0.5 text-xs text-muted">
                        {getRecipientDisplay(notificationToView, isArabic)}
                        {notificationToView.parent?.phone
                          ? ` • ${notificationToView.parent.phone}`
                          : ""}
                      </p>
                    )}
                  </div>

                  <div className="rounded-xl border border-line p-3">
                    <p className="text-xs text-muted">
                      {isArabic ? "حالة القراءة" : "Status"}
                    </p>
                    <p className="mt-1 font-bold text-ink">
                      {notificationToView.isRead
                        ? isArabic
                          ? "مقروء"
                          : "Read"
                        : isArabic
                          ? "غير مقروء"
                          : "Unread"}
                    </p>
                    {notificationToView.readAt && (
                      <p className="mt-0.5 text-xs text-muted">
                        {formatNotificationDate(notificationToView.readAt, isArabic)}
                      </p>
                    )}
                  </div>
                </div>

                <p className="text-xs text-muted">
                  {isArabic ? "تاريخ الإرسال: " : "Sent at: "}
                  {formatNotificationDate(notificationToView.createdAt, isArabic)}
                </p>
              </div>

              <div className="mt-5 flex flex-wrap justify-end gap-2.5 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setNotificationToView(null)}
                  className="h-10 rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page"
                >
                  {isArabic ? "إغلاق" : "Close"}
                </button>
                {!notificationToView.isRead && (
                  <button
                    type="button"
                    onClick={() => handleMarkAsRead(notificationToView)}
                    disabled={markingId === notificationToView.id}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-present px-4 text-sm font-bold text-white hover:bg-present/90 disabled:opacity-60"
                  >
                    <Check className="size-4" />
                    {isArabic ? "تحديد كمقروء" : "Mark as Read"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const target = notificationToView;
                    setNotificationToView(null);
                    setFormModal({ open: true, notification: target });
                  }}
                  className="h-10 rounded-xl bg-primary px-5 text-sm font-bold text-white hover:bg-primary/90"
                >
                  {isArabic ? "تعديل" : "Edit"}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* مودال تأكيد الحذف */}
      <ConfirmDialog
        open={Boolean(notificationToDelete)}
        variant="danger"
        icon={<Trash2 className="size-6" strokeWidth={2} />}
        title={isArabic ? "حذف الإشعار" : "Delete Notification"}
        description={
          notificationToDelete
            ? isArabic
              ? `هل أنت متأكد من حذف الإشعار "${notificationToDelete.title}"؟`
              : `Are you sure you want to delete "${notificationToDelete.title}"?`
            : ""
        }
        confirmLabel={isArabic ? "حذف" : "Delete"}
        cancelLabel={isArabic ? "إلغاء" : "Cancel"}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setNotificationToDelete(null)}
      />
    </div>
  );
}
