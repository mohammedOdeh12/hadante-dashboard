"use client";

import { useEffect } from "react";
import { Baby, Mail, Phone, ShieldCheck, User, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { parentsService } from "@/services/parents.service";
import type { Parent } from "@/types";

interface ParentDetailsModalProps {
  parent: Parent | null;
  onClose: () => void;
  onEdit: (parent: Parent) => void;
}

export function ParentDetailsModal({
  parent,
  onClose,
  onEdit,
}: ParentDetailsModalProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";

  const detailsQuery = useAsync(async () => {
    if (!parent) return null;
    return await parentsService.getById(parent.id);
  }, [parent?.id]);

  useEffect(() => {
    if (!parent) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [parent, onClose]);

  if (!parent) return null;

  const data = detailsQuery.data ?? parent;
  const children = data.children ?? [];

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-100 flex items-center justify-center p-4"
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <User className="size-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-ink">{data.name}</h2>
              <p className="text-xs text-muted" dir="ltr">
                ID: #{data.id}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-muted hover:bg-page hover:text-ink"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="flex items-center gap-2.5 rounded-xl bg-page p-3.5">
            <Phone className="size-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-xs text-muted">{isArabic ? "الهاتف" : "Phone"}</p>
              <p className="truncate text-sm font-bold text-ink" dir="ltr">
                {data.phone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl bg-page p-3.5">
            <Mail className="size-4 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-xs text-muted">{isArabic ? "البريد" : "Email"}</p>
              <p className="truncate text-sm font-semibold text-ink" dir="ltr">
                {data.email || "—"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 rounded-xl bg-page p-3.5">
            <ShieldCheck className="size-4 shrink-0 text-primary" />
            <div>
              <p className="text-xs text-muted">{isArabic ? "الحالة" : "Status"}</p>
              <p
                className={`text-sm font-bold ${
                  data.isActive ? "text-present" : "text-muted"
                }`}
              >
                {data.isActive
                  ? isArabic
                    ? "نشط"
                    : "Active"
                  : isArabic
                    ? "موقوف"
                    : "Inactive"}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-ink">
            <Baby className="size-4 text-primary" />
            {isArabic
              ? `الأطفال المرتبطون بحساب ولي الأمر (${children.length})`
              : `Linked Children (${children.length})`}
          </h3>

          {detailsQuery.loading ? (
            <p className="rounded-xl bg-page py-8 text-center text-sm text-muted">
              {isArabic ? "جارٍ تحميل الأطفال..." : "Loading children..."}
            </p>
          ) : children.length === 0 ? (
            <p className="rounded-xl bg-page py-8 text-center text-sm text-muted">
              {isArabic
                ? "لا يوجد أطفال مسجلون لهذا ولي الأمر حالياً"
                : "No children linked to this parent yet"}
            </p>
          ) : (
            <ul className="max-h-60 divide-y divide-line overflow-y-auto rounded-xl border border-line">
              {children.map((child) => (
                <li
                  key={child.id}
                  className="flex items-center justify-between px-4 py-3 text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex size-8 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">
                      {(child.firstName?.[0] ?? "").toUpperCase()}
                    </span>
                    <div>
                      <p className="font-semibold text-ink">
                        {child.firstName} {child.lastName}
                      </p>
                      {child.dateOfBirth && (
                        <p className="text-xs text-muted" dir="ltr">
                          {child.dateOfBirth}
                        </p>
                      )}
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      child.status === "active"
                        ? "bg-emerald-50 text-present"
                        : "bg-page text-muted"
                    }`}
                  >
                    {child.status === "active"
                      ? isArabic
                        ? "نشط"
                        : "Active"
                      : child.status || "—"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="mt-5 flex justify-end gap-2.5 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page"
          >
            {isArabic ? "إغلاق" : "Close"}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(data);
            }}
            className="h-10 rounded-xl bg-primary px-5 text-sm font-bold text-white hover:bg-primary/90"
          >
            {isArabic ? "تعديل البيانات" : "Edit Parent"}
          </button>
        </div>
      </div>
    </div>
  );
}
