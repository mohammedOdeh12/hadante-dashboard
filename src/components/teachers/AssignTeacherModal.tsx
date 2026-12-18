"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertCircle, GraduationCap, Pencil, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { teachersService } from "@/services/teachers.service";
import { SelectDropdown, type SelectOption } from "@/components/ui/SelectDropdown";
import type { Classroom, Teacher } from "@/types";

export interface EditingAssignment {
  assignmentId: string;
  teacherId: string;
  classroomId: string;
}

interface AssignTeacherModalProps {
  open: boolean;
  teachers: Teacher[];
  classrooms: Classroom[];
  defaultTeacherId?: string;
  editingAssignment?: EditingAssignment | null;
  onClose: () => void;
  onSaved: () => void;
}

export function AssignTeacherModal({
  open,
  teachers,
  classrooms,
  defaultTeacherId = "",
  editingAssignment = null,
  onClose,
  onSaved,
}: AssignTeacherModalProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const isEdit = Boolean(editingAssignment);

  const [teacherId, setTeacherId] = useState(
    editingAssignment?.teacherId ?? defaultTeacherId
  );
  const [classroomId, setClassroomId] = useState(
    editingAssignment?.classroomId ?? ""
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const teacherOptions = useMemo<SelectOption[]>(
    () =>
      teachers.map((t) => ({
        value: String(t.id),
        label: t.name,
        subtitle: t.phone || t.email || undefined,
      })),
    [teachers]
  );

  const classroomOptions = useMemo<SelectOption[]>(
    () =>
      classrooms.map((c) => ({
        value: String(c.id),
        label: c.name,
        subtitle:
          c.minAge != null && c.maxAge != null
            ? isArabic
              ? `العمر: ${c.minAge} - ${c.maxAge} سنة`
              : `Age: ${c.minAge} - ${c.maxAge} yrs`
            : undefined,
      })),
    [classrooms, isArabic]
  );

  useEffect(() => {
    if (!open) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    if (!teacherId) {
      setErrorMessage(isArabic ? "يرجى اختيار المعلمة" : "Please select a teacher");
      return;
    }

    if (!classroomId) {
      setErrorMessage(isArabic ? "يرجى اختيار الصف" : "Please select a class");
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit && editingAssignment) {
        await teachersService.updateAssignment(editingAssignment.assignmentId, {
          teacherId,
          classroomId,
        });
      } else {
        await teachersService.assign({
          teacherId,
          classroomId,
        });
      }
      onSaved();
    } catch (err) {
      setErrorMessage(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "حدث خطأ أثناء حفظ التعيين"
            : "Failed to save assignment"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="assign-teacher-title"
      className="fixed inset-0 z-100 flex items-center justify-center p-4"
    >
      <div
        onClick={() => !submitting && onClose()}
        aria-hidden="true"
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-200"
      />

      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-line bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
              {isEdit ? <Pencil className="size-5" /> : <GraduationCap className="size-5" />}
            </span>
            <div>
              <h2 id="assign-teacher-title" className="text-xl font-bold text-ink">
                {isEdit
                  ? isArabic
                    ? "تعديل تعيين المعلمة"
                    : "Edit Teacher Assignment"
                  : isArabic
                    ? "تعيين معلمة لصف"
                    : "Assign Teacher to Class"}
              </h2>
              <p className="text-xs text-muted">
                {isEdit
                  ? isArabic
                    ? "تغيير المعلمة أو الصف المرتبط بهذا التعيين"
                    : "Change the teacher or assigned class"
                  : isArabic
                    ? "اختر المعلمة والصف لربطهما معاً"
                    : "Select a teacher and classroom to link them"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close"
            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-page hover:text-ink disabled:opacity-50"
          >
            <X className="size-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-absent/30 bg-red-50 p-3.5 text-sm text-absent">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-sm font-bold text-ink">
              {isArabic ? "المعلمة *" : "Teacher *"}
            </label>
            <SelectDropdown
              value={teacherId}
              options={teacherOptions}
              onChange={setTeacherId}
              searchable
              searchPlaceholder={isArabic ? "ابحث باسم المعلمة..." : "Search teacher..."}
              emptyText={isArabic ? "لا توجد معلمات مطابقات" : "No matching teachers"}
              placeholder={isArabic ? "اختر المعلمة..." : "Select teacher..."}
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-bold text-ink">
              {isArabic ? "الصف *" : "Classroom *"}
            </label>
            <SelectDropdown
              value={classroomId}
              options={classroomOptions}
              onChange={setClassroomId}
              searchable
              searchPlaceholder={isArabic ? "ابحث باسم الصف..." : "Search class..."}
              emptyText={isArabic ? "لا توجد صفوف مطابقة" : "No matching classes"}
              placeholder={isArabic ? "اختر الصف..." : "Select classroom..."}
            />
          </div>

          <div className="flex flex-col-reverse gap-2.5 border-t border-line pt-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-11 rounded-xl border border-line bg-white px-5 text-sm font-semibold text-ink transition-colors hover:bg-page disabled:opacity-50"
            >
              {isArabic ? "إلغاء" : "Cancel"}
            </button>

            <button
              type="submit"
              disabled={submitting}
              className="h-11 rounded-xl bg-primary px-6 text-sm font-bold text-white shadow-sm transition-all hover:bg-primary/90 active:scale-95 disabled:opacity-60"
            >
              {submitting
                ? isArabic
                  ? "جارٍ الحفظ..."
                  : "Saving..."
                : isEdit
                  ? isArabic
                    ? "حفظ التعديل"
                    : "Save Changes"
                  : isArabic
                    ? "تأكيد التعيين"
                    : "Assign Teacher"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
