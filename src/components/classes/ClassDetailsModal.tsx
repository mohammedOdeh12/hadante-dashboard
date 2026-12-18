"use client";

import { useEffect } from "react";
import { Baby, GraduationCap, Shapes, Users, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { groupsService } from "@/services/groups.service";
import type { Classroom } from "@/types";

interface ClassDetailsModalProps {
  classroom: Classroom | null;
  onClose: () => void;
  onEdit: (classroom: Classroom) => void;
}

export function ClassDetailsModal({
  classroom,
  onClose,
  onEdit,
}: ClassDetailsModalProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";

  const detailsQuery = useAsync(async () => {
    if (!classroom) return null;
    return await groupsService.getById(classroom.id);
  }, [classroom?.id]);

  useEffect(() => {
    if (!classroom) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [classroom, onClose]);

  if (!classroom) return null;

  const data = detailsQuery.data ?? classroom;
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
              <Shapes className="size-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold text-ink">{data.name}</h2>
              <p className="text-xs text-muted">
                {data.minAge != null && data.maxAge != null
                  ? isArabic
                    ? `الفئة العمرية: ${data.minAge} - ${data.maxAge} سنة`
                    : `Age Group: ${data.minAge} - ${data.maxAge} yrs`
                  : isArabic
                    ? "فئة عمرية مفتوحة"
                    : "All ages"}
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

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="flex items-center gap-3 rounded-xl bg-page p-3.5">
            <GraduationCap className="size-5 shrink-0 text-primary" />
            <div className="min-w-0">
              <p className="text-xs text-muted">
                {isArabic ? "المعلمة المسؤولة" : "Assigned Teacher"}
              </p>
              <p className="truncate text-sm font-bold text-ink">
                {data.teacher?.name ?? (isArabic ? "غير محدد" : "Unassigned")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-page p-3.5">
            <Users className="size-5 shrink-0 text-primary" />
            <div>
              <p className="text-xs text-muted">
                {isArabic ? "عدد الأطفال / السعة" : "Enrolled / Capacity"}
              </p>
              <p className="text-sm font-bold text-ink">
                {data.capacity != null
                  ? `${data.childrenCount} / ${data.capacity}`
                  : data.childrenCount}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-5">
          <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-ink">
            <Baby className="size-4 text-primary" />
            {isArabic
              ? `الأطفال المسجلون في الصف (${children.length})`
              : `Enrolled Children (${children.length})`}
          </h3>

          {detailsQuery.loading ? (
            <p className="rounded-xl bg-page py-8 text-center text-sm text-muted">
              {isArabic ? "جارٍ تحميل الأطفال..." : "Loading children..."}
            </p>
          ) : children.length === 0 ? (
            <p className="rounded-xl bg-page py-8 text-center text-sm text-muted">
              {isArabic ? "لا يوجد أطفال مسجلون في هذا الصف حالياً" : "No children enrolled yet"}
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
                    <span className="font-semibold text-ink">
                      {child.firstName} {child.lastName}
                    </span>
                  </div>
                  <div className="text-end text-xs text-muted">
                    {child.parentName && <p>{child.parentName}</p>}
                    {child.parentPhone && <p dir="ltr">{child.parentPhone}</p>}
                  </div>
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
            {isArabic ? "تعديل الصف" : "Edit Class"}
          </button>
        </div>
      </div>
    </div>
  );
}
