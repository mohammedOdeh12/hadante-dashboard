"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertCircle, Pencil, Shapes, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api/client";
import { groupsService } from "@/services/groups.service";
import { SelectDropdown, type SelectOption } from "@/components/ui/SelectDropdown";
import type { Classroom } from "@/types";

interface ClassFormModalProps {
  open: boolean;
  classroom: Classroom | null;
  onClose: () => void;
  onSaved: () => void;
}

function extractTeacherOptions(payload: unknown): SelectOption[] {
  let list: Record<string, unknown>[] = [];

  if (Array.isArray(payload)) {
    list = payload as Record<string, unknown>[];
  } else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of ["data", "teachers", "users", "items", "results"]) {
      if (Array.isArray(obj[key])) {
        list = obj[key] as Record<string, unknown>[];
        break;
      }
    }
  }

  return list
    .map((item): SelectOption | null => {
      const id = item.id != null ? String(item.id) : "";
      if (!id) return null;

      const rawRole = item.role;
      const roleName =
        typeof rawRole === "string"
          ? rawRole
          : rawRole && typeof rawRole === "object" && "name" in rawRole
            ? String((rawRole as { name?: unknown }).name ?? "")
            : "";
      const normalizedRole = roleName.toLowerCase().replace(/[\s_-]+/g, "");
      if (normalizedRole === "superadmin" || normalizedRole === "parent") return null;

      const name =
        (typeof item.name === "string" && item.name.trim()) ||
        (typeof item.fullName === "string" && item.fullName.trim()) ||
        `#${id}`;

      const subtitle =
        (typeof item.email === "string" && item.email.trim()) ||
        (typeof item.phone === "string" && item.phone.trim()) ||
        undefined;

      return {
        value: id,
        label: name,
        subtitle,
      };
    })
    .filter((opt): opt is SelectOption => opt !== null);
}

export function ClassFormModal({
  open,
  classroom,
  onClose,
  onSaved,
}: ClassFormModalProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const isEdit = Boolean(classroom);

  const [name, setName] = useState(classroom?.name ?? "");
  const [capacity, setCapacity] = useState(
    classroom?.capacity != null ? String(classroom.capacity) : ""
  );
  const [minAge, setMinAge] = useState(
    classroom?.minAge != null ? String(classroom.minAge) : ""
  );
  const [maxAge, setMaxAge] = useState(
    classroom?.maxAge != null ? String(classroom.maxAge) : ""
  );
  const [teacherId, setTeacherId] = useState(
    classroom?.teacher?.id ? String(classroom.teacher.id) : ""
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

   const teachersQuery = useAsync(async () => {
    if (!open) return [];
    const res = await api.get<unknown>("/nursery/class-teachers/teachers");
    return extractTeacherOptions(res);
  }, [open]);


  const teacherOptions = useMemo<SelectOption[]>(
    () => [
      { value: "", label: isArabic ? "بدون معلمة حالياً" : "No teacher assigned" },
      ...(teachersQuery.data ?? []),
    ],
    [teachersQuery.data, isArabic]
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

    if (!name.trim()) {
      setErrorMessage(isArabic ? "يرجى إدخال اسم الصف" : "Please enter class name");
      return;
    }

    const parsedCapacity = capacity.trim() !== "" ? Number(capacity) : null;
    const parsedMinAge = minAge.trim() !== "" ? Number(minAge) : null;
    const parsedMaxAge = maxAge.trim() !== "" ? Number(maxAge) : null;

    if (parsedCapacity !== null && (!Number.isInteger(parsedCapacity) || parsedCapacity < 1)) {
      setErrorMessage(
        isArabic ? "السعة القصوى يجب أن تكون رقماً صحيحاً أكبر من 0" : "Capacity must be at least 1"
      );
      return;
    }

    if (
      (parsedMinAge !== null && parsedMinAge < 0) ||
      (parsedMaxAge !== null && parsedMaxAge < 0)
    ) {
      setErrorMessage(
        isArabic ? "العمر لا يمكن أن يكون رقماً سالباً" : "Age cannot be negative"
      );
      return;
    }

    if (parsedMinAge !== null && parsedMaxAge !== null && parsedMinAge > parsedMaxAge) {
      setErrorMessage(
        isArabic
          ? "الحد الأدنى للعمر لا يمكن أن يكون أكبر من الحد الأقصى"
          : "Minimum age cannot exceed maximum age"
      );
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: name.trim(),
        capacity: parsedCapacity,
        minAge: parsedMinAge,
        maxAge: parsedMaxAge,
        teacherId: teacherId || null,
      };

      if (isEdit && classroom) {
        await groupsService.update(classroom.id, payload);
      } else {
        await groupsService.create(payload);
      }
      onSaved();
    } catch (err) {
      setErrorMessage(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "حدث خطأ أثناء حفظ بيانات الصف"
            : "Failed to save class details"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="class-modal-title"
      className="fixed inset-0 z-100 flex items-center justify-center p-4"
    >
      <div
        onClick={() => !submitting && onClose()}
        aria-hidden="true"
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-200"
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
              {isEdit ? <Pencil className="size-5" /> : <Shapes className="size-5" />}
            </span>
            <div>
              <h2 id="class-modal-title" className="text-xl font-bold text-ink">
                {isEdit
                  ? isArabic
                    ? "تعديل بيانات الصف"
                    : "Edit Class"
                  : isArabic
                    ? "إضافة صف جديد"
                    : "Add New Class"}
              </h2>
              <p className="text-xs text-muted">
                {isEdit
                  ? isArabic
                    ? "تحديث اسم الصف والسعة والفئة العمرية والمعلمة المسؤولة"
                    : "Update class name, capacity, age range, and assigned teacher"
                  : isArabic
                    ? "أدخل بيانات الصف وحدد الفئة العمرية والمعلمة المسؤولة"
                    : "Enter class details, age group, and assigned teacher"}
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
              {isArabic ? "اسم الصف *" : "Class Name *"}
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isArabic ? "مثال: صف الفراشات" : "e.g. Butterflies Class"}
              className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "السعة القصوى" : "Capacity"}
              </label>
              <input
                type="number"
                min={1}
                step={1}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                placeholder={isArabic ? "مثال: 15" : "e.g. 15"}
                className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "من عمر (سنة)" : "Min Age (yrs)"}
              </label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={minAge}
                onChange={(e) => setMinAge(e.target.value)}
                placeholder="1"
                className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "إلى عمر (سنة)" : "Max Age (yrs)"}
              </label>
              <input
                type="number"
                min={0}
                step="0.5"
                value={maxAge}
                onChange={(e) => setMaxAge(e.target.value)}
                placeholder="3"
                className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-bold text-ink">
              {isArabic ? "المعلمة المسؤولة" : "Assigned Teacher"}
            </label>
            <SelectDropdown
              value={teacherId}
              options={teacherOptions}
              onChange={setTeacherId}
              disabled={teachersQuery.loading}
              searchable
              searchPlaceholder={isArabic ? "ابحث عن معلمة..." : "Search teacher..."}
              emptyText={isArabic ? "لا توجد معلمات مطابقات" : "No matching teachers"}
              placeholder={
                teachersQuery.loading
                  ? isArabic
                    ? "جارٍ تحميل المعلمات..."
                    : "Loading teachers..."
                  : isArabic
                    ? "اختر المعلمة..."
                    : "Select teacher..."
              }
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
                    ? "حفظ التعديلات"
                    : "Save Changes"
                  : isArabic
                    ? "إضافة الصف"
                    : "Add Class"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
