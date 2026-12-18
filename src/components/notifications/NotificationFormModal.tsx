"use client";

import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { notificationsService } from "@/services/notifications.service";
import type {
  NotificationRecipientType,
  NotificationType,
  NurseryNotification,
} from "@/types";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import {
  NOTIFICATION_TYPE_VALUES,
  emitNotificationsUpdated,
  getNotificationTypeMeta,
  getRecipientDisplay,
} from "./notificationHelpers";

interface NotificationFormModalProps {
  open: boolean;
  notification: NurseryNotification | null;
  onClose: () => void;
  onSaved: () => void;
}

interface NotificationFormContentProps {
  notification: NurseryNotification | null;
  onClose: () => void;
  onSaved: () => void;
}

export function NotificationFormModal({
  open,
  notification,
  onClose,
  onSaved,
}: NotificationFormModalProps) {
  if (!open) return null;

  return (
    <NotificationFormContent
      key={notification ? `notif-edit-${notification.id}` : "notif-create"}
      notification={notification}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function NotificationFormContent({
  notification,
  onClose,
  onSaved,
}: NotificationFormContentProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const isEdit = Boolean(notification);

  const [title, setTitle] = useState(notification?.title ?? "");
  const [body, setBody] = useState(notification?.body ?? "");
  const [type, setType] = useState<NotificationType>(notification?.type ?? "general");
  const [recipientType, setRecipientType] = useState<NotificationRecipientType>(
    notification?.recipientType ?? "all_parents"
  );
  const [parentId, setParentId] = useState(notification?.parent?.id ?? "");
  const [childId, setChildId] = useState(notification?.child?.id ?? "");
  const [isRead, setIsRead] = useState(Boolean(notification?.isRead));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parentsQuery = useAsync(async () => {
    if (isEdit) return [];
    return await notificationsService.listParents();
  }, [isEdit]);

  const childrenQuery = useAsync(async () => {
    if (isEdit) return [];
    return await notificationsService.listChildren();
  }, [isEdit]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, saving]);

  const typeOptions = NOTIFICATION_TYPE_VALUES.map((value) => {
    const meta = getNotificationTypeMeta(value);
    return {
      value,
      label: isArabic ? meta.labelAr : meta.labelEn,
    };
  });

  const recipientOptions = [
    {
      value: "all_parents",
      label: isArabic ? "جميع أولياء الأمور" : "All Parents",
    },
    {
      value: "parent",
      label: isArabic ? "ولي أمر محدد" : "Specific Parent",
    },
    {
      value: "child",
      label: isArabic ? "طفل محدد" : "Specific Child",
    },
  ];

  const parentOptions = [
    { value: "", label: isArabic ? "اختر ولي الأمر..." : "Select parent..." },
    ...(parentsQuery.data ?? []).map((p) => ({
      value: p.id,
      label: p.phone ? `${p.name} (${p.phone})` : p.name,
    })),
  ];

  const childOptions = [
    { value: "", label: isArabic ? "اختر الطفل..." : "Select child..." },
    ...(childrenQuery.data ?? []).map((c) => ({
      value: c.id,
      label: c.name,
    })),
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedBody = body.trim();

    if (!trimmedTitle) {
      setError(isArabic ? "عنوان الإشعار مطلوب" : "Notification title is required");
      return;
    }
    if (!trimmedBody) {
      setError(isArabic ? "نص الإشعار مطلوب" : "Notification message is required");
      return;
    }
    if (!isEdit && recipientType === "parent" && !parentId) {
      setError(isArabic ? "يرجى اختيار ولي الأمر المستهدف" : "Please select a parent");
      return;
    }
    if (!isEdit && recipientType === "child" && !childId) {
      setError(isArabic ? "يرجى اختيار الطفل المستهدف" : "Please select a child");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (notification) {
        await notificationsService.update(notification.id, {
          title: trimmedTitle,
          body: trimmedBody,
          type,
          isRead,
        });
      } else {
        await notificationsService.create({
          title: trimmedTitle,
          body: trimmedBody,
          type,
          recipientType,
          parentId: recipientType === "parent" ? parentId : undefined,
          childId: recipientType === "child" ? childId : undefined,
        });
      }
      emitNotificationsUpdated();
      onSaved();
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر حفظ الإشعار"
            : "Failed to save notification"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-100 flex items-center justify-center p-4"
    >
      <div
        onClick={() => {
          if (!saving) onClose();
        }}
        aria-hidden="true"
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-line pb-4">
          <h2 className="text-xl font-bold text-ink">
            {isEdit
              ? isArabic
                ? "تعديل الإشعار"
                : "Edit Notification"
              : isArabic
                ? "إرسال إشعار جديد"
                : "Send Notification"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="rounded-lg p-1.5 text-muted hover:bg-page hover:text-ink disabled:opacity-50"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-absent/30 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-absent">
              {error}
            </div>
          )}

          {/* التصنيف */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-ink">
              {isArabic ? "تصنيف الإشعار" : "Notification Type"}
            </label>
            <div className={saving ? "pointer-events-none opacity-60" : ""}>
              <SelectDropdown
                value={type}
                onChange={(val) => setType(val as NotificationType)}
                options={typeOptions}
                className="w-full"
                triggerClassName="h-11 bg-page/40 font-semibold"
              />
            </div>
          </div>

          {/* المستلم */}
          {isEdit && notification ? (
            <div className="rounded-xl border border-line bg-page p-3 text-sm">
              <p className="text-xs text-muted">
                {isArabic ? "المستلم (غير قابل للتغيير)" : "Recipient (read-only)"}
              </p>
              <p className="mt-0.5 font-bold text-ink">
                {getRecipientDisplay(notification, isArabic)}
              </p>
            </div>
          ) : (
            <>
              <div>
                <label className="mb-1.5 block text-sm font-semibold text-ink">
                  {isArabic ? "إرسال إلى" : "Send To"}
                </label>
                <div className={saving ? "pointer-events-none opacity-60" : ""}>
                  <SelectDropdown
                    value={recipientType}
                    onChange={(val) => {
                      const next = val as NotificationRecipientType;
                      setRecipientType(next);
                      setParentId("");
                      setChildId("");
                    }}
                    options={recipientOptions}
                    className="w-full"
                    triggerClassName="h-11 bg-page/40 font-semibold"
                  />
                </div>
              </div>

              {recipientType === "parent" && (
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-ink">
                    {isArabic ? "ولي الأمر" : "Parent"}
                  </label>
                  <div className={saving ? "pointer-events-none opacity-60" : ""}>
                    <SelectDropdown
                      value={parentId}
                      onChange={setParentId}
                      options={parentOptions}
                      className="w-full"
                      triggerClassName="h-11 bg-page/40 font-semibold"
                    />
                  </div>
                </div>
              )}

              {recipientType === "child" && (
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-ink">
                    {isArabic ? "الطفل" : "Child"}
                  </label>
                  <div className={saving ? "pointer-events-none opacity-60" : ""}>
                    <SelectDropdown
                      value={childId}
                      onChange={setChildId}
                      options={childOptions}
                      className="w-full"
                      triggerClassName="h-11 bg-page/40 font-semibold"
                    />
                  </div>
                </div>
              )}
            </>
          )}

          {/* العنوان */}
          <div>
            <label
              htmlFor="notif-title"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              {isArabic ? "عنوان الإشعار" : "Title"}
            </label>
            <input
              id="notif-title"
              type="text"
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={saving}
              placeholder={
                isArabic ? "مثال: تذكير بموعد الرحلة المدرسية" : "e.g. Field trip reminder"
              }
              className="h-11 w-full rounded-xl border border-line bg-page/40 px-3.5 text-sm text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
            />
          </div>

          {/* نص الإشعار */}
          <div>
            <label
              htmlFor="notif-body"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              {isArabic ? "نص الإشعار" : "Message"}
            </label>
            <textarea
              id="notif-body"
              rows={4}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              disabled={saving}
              placeholder={
                isArabic
                  ? "اكتب تفاصيل الإشعار المراد إرساله..."
                  : "Write the notification message..."
              }
              className="w-full resize-y rounded-xl border border-line bg-page/40 p-3 text-sm leading-relaxed text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
            />
          </div>

          {/* حالة القراءة عند التعديل */}
          {isEdit && (
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-page/50 px-3.5 py-2.5 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={isRead}
                onChange={(e) => setIsRead(e.target.checked)}
                disabled={saving}
                className="size-4 accent-primary"
              />
              <span>{isArabic ? "تحديد كمقروء" : "Mark as read"}</span>
            </label>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-2.5 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-10 rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page disabled:opacity-50"
          >
            {isArabic ? "إلغاء" : "Cancel"}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white hover:bg-primary/90 disabled:opacity-60"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            {isEdit
              ? isArabic
                ? "حفظ التعديلات"
                : "Save Changes"
              : isArabic
                ? "إرسال الإشعار"
                : "Send Notification"}
          </button>
        </div>
      </form>
    </div>
  );
}
