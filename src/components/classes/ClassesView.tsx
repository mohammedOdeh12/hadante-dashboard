"use client";

import { useState } from "react";
import {
  Baby,
  Eye,
  GraduationCap,
  Pencil,
  Plus,
  Shapes,
  Trash2,
  Users,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { useDebounce } from "@/hooks/useDebounce";
import { groupsService } from "@/services/groups.service";
import type { Classroom } from "@/types";
import { LoadingBox } from "@/components/dashboard/LoadingBox";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchInput } from "@/components/ui/SearchInput";
import { ClassFormModal } from "./ClassFormModal";
import { ClassDetailsModal } from "./ClassDetailsModal";

export function ClassesView() {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);

  const [formModal, setFormModal] = useState<{
    open: boolean;
    classroom: Classroom | null;
  }>({ open: false, classroom: null });

  const [classroomToView, setClassroomToView] = useState<Classroom | null>(null);
  const [classroomToDelete, setClassroomToDelete] = useState<Classroom | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const classesQuery = useAsync(
    () => groupsService.list({ search: debouncedSearch }),
    [debouncedSearch]
  );

  async function handleConfirmDelete() {
    if (!classroomToDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await groupsService.remove(classroomToDelete.id);
      setClassroomToDelete(null);
      classesQuery.reload();
    } catch (err) {
      setClassroomToDelete(null);
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر حذف الصف"
            : "Failed to delete class"
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            {isArabic ? "إدارة الصفوف" : "Classes Management"}
          </h1>
          <p className="mt-1 text-muted">
            {isArabic
              ? "عرض وتنظيم صفوف الحضانة والفئات العمرية والمعلمات المسؤولات"
              : "View and manage nursery classes, age ranges, and assigned teachers"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormModal({ open: true, classroom: null })}
          className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-lg font-bold text-white shadow-md transition-colors hover:bg-primary/90 active:scale-95"
        >
          {isArabic ? "إضافة صف جديد" : "Add New Class"}
                    <Plus className="size-5" />

        </button>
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

      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder={
            isArabic
              ? "ابحث باسم الصف أو اسم المعلمة..."
              : "Search by class or teacher name..."
          }
          className="max-w-xl"
        />
      </div>

      {classesQuery.error || !classesQuery.data ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
          <LoadingBox error={classesQuery.error} onRetry={classesQuery.reload} />
        </div>
      ) : classesQuery.data.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white py-16 text-center text-muted shadow-sm">
          {isArabic ? "لا توجد صفوف مسجلة حالياً" : "No classes found"}
        </div>
      ) : (
        <div
          className={`grid gap-5 sm:grid-cols-2 xl:grid-cols-3 ${
            classesQuery.loading ? "opacity-60 transition-opacity" : "transition-opacity"
          }`}
        >
          {classesQuery.data.map((cls) => {
            const hasCapacity = cls.capacity != null && cls.capacity > 0;
            const ratio = hasCapacity
              ? Math.min(100, Math.round((cls.childrenCount / cls.capacity!) * 100))
              : 0;
            const isFull = hasCapacity && cls.childrenCount >= cls.capacity!;

            return (
              <div
                key={cls.id}
                className="flex flex-col justify-between rounded-2xl border border-line bg-white p-5 shadow-sm transition-shadow hover:shadow-md"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
                        <Shapes className="size-6" />
                      </span>
                      <div>
                        <h3 className="text-lg font-bold text-ink">{cls.name}</h3>
                        <p className="text-xs text-muted">
                          {cls.minAge != null && cls.maxAge != null
                            ? isArabic
                              ? `العمر: ${cls.minAge} - ${cls.maxAge} سنة`
                              : `Age: ${cls.minAge} - ${cls.maxAge} yrs`
                            : isArabic
                              ? "جميع الأعمار"
                              : "All ages"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-muted">
                      <button
                        type="button"
                        onClick={() => setClassroomToView(cls)}
                        title={isArabic ? "عرض التفاصيل" : "View Details"}
                        className="rounded-lg p-2 transition-colors hover:bg-page hover:text-ink"
                      >
                        <Eye className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormModal({ open: true, classroom: cls })}
                        title={isArabic ? "تعديل" : "Edit"}
                        className="rounded-lg p-2 transition-colors hover:bg-page hover:text-ink"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setClassroomToDelete(cls)}
                        title={isArabic ? "حذف" : "Delete"}
                        className="rounded-lg p-2 transition-colors hover:bg-red-50 hover:text-absent"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2.5 rounded-xl bg-page p-3.5 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-muted">
                        <GraduationCap className="size-4 text-primary" />
                        {isArabic ? "المعلمة:" : "Teacher:"}
                      </span>
                      <span className="font-semibold text-ink">
                        {cls.teacher?.name ?? (isArabic ? "غير محدد" : "Unassigned")}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-muted">
                        <Baby className="size-4 text-primary" />
                        {isArabic ? "الأطفال المسجلون:" : "Enrolled:"}
                      </span>
                      <span
                        className={`font-bold ${
                          isFull ? "text-stat-orange" : "text-present"
                        }`}
                      >
                        {hasCapacity
                          ? `${cls.childrenCount} / ${cls.capacity}`
                          : cls.childrenCount}
                      </span>
                    </div>
                  </div>
                </div>

                {hasCapacity && (
                  <div className="mt-4">
                    <div className="mb-1.5 flex items-center justify-between text-xs text-muted">
                      <span className="flex items-center gap-1">
                        <Users className="size-3.5" />
                        {isArabic ? "نسبة الإشغال" : "Occupancy"}
                      </span>
                      <span className="font-semibold">{ratio}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-page">
                      <div
                        className={`h-full rounded-full transition-all ${
                          isFull ? "bg-stat-orange" : "bg-primary"
                        }`}
                        style={{ width: `${ratio}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ClassFormModal
        key={formModal.open ? (formModal.classroom?.id ?? "new") : "closed"}
        open={formModal.open}
        classroom={formModal.classroom}
        onClose={() => setFormModal({ open: false, classroom: null })}
        onSaved={() => {
          setFormModal({ open: false, classroom: null });
          classesQuery.reload();
        }}
      />

      <ClassDetailsModal
        classroom={classroomToView}
        onClose={() => setClassroomToView(null)}
        onEdit={(cls) => setFormModal({ open: true, classroom: cls })}
      />

      <ConfirmDialog
        open={Boolean(classroomToDelete)}
        variant="danger"
        icon={<Trash2 className="size-6" strokeWidth={2} />}
        title={isArabic ? "حذف الصف" : "Delete Class"}
        description={
          classroomToDelete
            ? isArabic
              ? `هل أنت متأكد من حذف صف "${classroomToDelete.name}"؟ سيتم فك ارتباط الأطفال المسجلين به دون حذفهم.`
              : `Are you sure you want to delete "${classroomToDelete.name}"? Enrolled children will be unassigned but not deleted.`
            : ""
        }
        confirmLabel={isArabic ? "حذف" : "Delete"}
        cancelLabel={isArabic ? "إلغاء" : "Cancel"}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setClassroomToDelete(null)}
      />
    </div>
  );
}
