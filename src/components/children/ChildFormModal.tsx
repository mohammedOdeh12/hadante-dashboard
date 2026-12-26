"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertCircle, Pencil, UserPlus, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api/client";
import { childrenService } from "@/services/children.service";
import { SelectDropdown, type SelectOption } from "@/components/ui/SelectDropdown";
import type { Child, ChildStatus } from "@/types";

export interface ClassroomOption {
  id: string;
  name: string;
  minAge?: number | null;
  maxAge?: number | null;
}

interface ChildFormModalProps {
  open: boolean;
  child: Child | null;
  groups: ClassroomOption[];
  onClose: () => void;
  onSaved: () => void;
}

interface ParentNameInfo {
  firstName: string;
  lastName: string;
}

interface ParentsData {
  options: SelectOption[];
  byId: Record<string, ParentNameInfo>;
}

function extractParentsData(payload: unknown): ParentsData {
  let list: Record<string, unknown>[] = [];

  if (Array.isArray(payload)) {
    list = payload as Record<string, unknown>[];
  } else if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of ["data", "parents", "items", "results"]) {
      if (Array.isArray(obj[key])) {
        list = obj[key] as Record<string, unknown>[];
        break;
      }
    }
  }

  const options: SelectOption[] = [];
  const byId: Record<string, ParentNameInfo> = {};

  for (const item of list) {
    const id = item.id != null ? String(item.id) : "";
    if (!id) continue;

    const first = typeof item.firstName === "string" ? item.firstName.trim() : "";
    const last = typeof item.lastName === "string" ? item.lastName.trim() : "";
    const rawName = typeof item.name === "string" ? item.name.trim() : "";
    const fullName = `${first} ${last}`.trim();
    const name = fullName || rawName || `#${id}`;
    const phone = typeof item.phone === "string" ? item.phone.trim() : "";

    const nameParts = rawName ? rawName.split(/\s+/) : [];
    const resolvedFirstName = first || (nameParts.length > 0 ? nameParts[0] : "");
    const resolvedLastName =
      last || (nameParts.length > 1 ? nameParts[nameParts.length - 1] : "");

    options.push({
      value: id,
      label: name,
      subtitle: phone || undefined,
    });

    byId[id] = {
      firstName: resolvedFirstName,
      lastName: resolvedLastName,
    };
  }

  return { options, byId };
}

export function ChildFormModal({
  open,
  child,
  groups,
  onClose,
  onSaved,
}: ChildFormModalProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const isEdit = Boolean(child);
  const initialParentId = child?.parent?.id ? String(child.parent.id) : "";

  const [firstName, setFirstName] = useState(child?.firstName ?? "");
  const [lastName, setLastName] = useState(child?.lastName ?? "");
  const [dateOfBirth, setDateOfBirth] = useState(
    child?.dateOfBirth ? String(child.dateOfBirth).slice(0, 10) : ""
  );
  const [gender, setGender] = useState(child?.gender ?? "");
  const [parentId, setParentId] = useState(initialParentId);
  const [groupId, setGroupId] = useState(child?.group?.id ? String(child.group.id) : "");
  const [status, setStatus] = useState<ChildStatus>(child?.status ?? "active");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const parentsQuery = useAsync(async (): Promise<ParentsData> => {
    if (!open) return { options: [], byId: {} };
    const res = await api.get<unknown>("/nursery/parents");
    return extractParentsData(res);
  }, [open]);

  function handleParentChange(nextParentId: string) {
  setParentId(nextParentId);

  const selectedParent = parentsQuery.data?.byId[nextParentId];
  if (!selectedParent) return;

  const parentFullName = [selectedParent.firstName, selectedParent.lastName]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" ");

  if (!isEdit || !lastName.trim() || nextParentId !== initialParentId) {
    if (parentFullName || !isEdit) {
      setLastName(parentFullName);
    }
  }
}


  const genderOptions = useMemo<SelectOption[]>(
    () => [
      { value: "Male", label: isArabic ? "ذكر" : "Male" },
      { value: "Female", label: isArabic ? "أنثى" : "Female" },
    ],
    [isArabic]
  );

  const classOptions = useMemo<SelectOption[]>(
    () => [
      { value: "", label: isArabic ? "بدون صف حالياً" : "No class assigned" },
      ...groups.map((g) => ({
        value: g.id,
        label: g.name,
        subtitle:
          g.minAge != null && g.maxAge != null
            ? isArabic
              ? `العمر: ${g.minAge} - ${g.maxAge} سنة`
              : `Age: ${g.minAge} - ${g.maxAge} yrs`
            : undefined,
      })),
    ],
    [groups, isArabic]
  );

  const statusOptions = useMemo<SelectOption[]>(
    () => [
      { value: "active", label: isArabic ? "نشط" : "Active", dotClass: "bg-present" },
      { value: "inactive", label: isArabic ? "غير نشط" : "Inactive", dotClass: "bg-gray-400" },
      {
        value: "expired",
        label: isArabic ? "منتهي الاشتراك" : "Expired",
        dotClass: "bg-stat-orange",
      },
    ],
    [isArabic]
  );

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, submitting, onClose]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErrorMessage(null);

    if (!firstName.trim() || !lastName.trim()) {
      setErrorMessage(
        isArabic ? "يرجى إدخال الاسم الأول واسم العائلة" : "Please enter first and last name"
      );
      return;
    }

    if (!parentId) {
      setErrorMessage(isArabic ? "يرجى اختيار ولي الأمر" : "Please select a parent");
      return;
    }

    setSubmitting(true);
    try {
      if (isEdit && child) {
        await childrenService.update(child.id, {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          dateOfBirth,
          gender: gender || null,
          parentId,
          classroomId: groupId || null,
          status,
        });
      } else {
        await childrenService.create({
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          dateOfBirth,
          gender: gender || null,
          parentId,
          classroomId: groupId || null,
          status,
        });
      }
      onSaved();
    } catch (err) {
      setErrorMessage(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "حدث خطأ أثناء حفظ بيانات الطفل"
            : "Failed to save child details"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="child-modal-title"
      className="fixed inset-0 z-100 flex items-center justify-center p-4"
    >
      <div
        onClick={() => !submitting && onClose()}
        aria-hidden="true"
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-200"
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
              {isEdit ? <Pencil className="size-5" /> : <UserPlus className="size-5" />}
            </span>
            <div>
              <h2 id="child-modal-title" className="text-xl font-bold text-ink">
                {isEdit
                  ? isArabic
                    ? "تعديل بيانات الطفل"
                    : "Edit Child"
                  : isArabic
                    ? "إضافة طفل جديد"
                    : "Add New Child"}
              </h2>
              <p className="text-xs text-muted">
                {isEdit
                  ? isArabic
                    ? "تحديث معلومات الطفل والصف المرتبط به"
                    : "Update child information and assigned class"
                  : isArabic
                    ? "اختر ولي الأمر أولاً ليتعبّى اسم العائلة تلقائياً"
                    : "Select the parent first to auto-fill the last name"}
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
              {isArabic ? "ولي الأمر *" : "Parent *"}
            </label>
            <SelectDropdown
              value={parentId}
              options={parentsQuery.data?.options ?? []}
              onChange={handleParentChange}
              disabled={parentsQuery.loading}
              searchable
              searchPlaceholder={isArabic ? "ابحث بالاسم أو رقم الهاتف..." : "Search by name or phone..."}
              emptyText={isArabic ? "لا يوجد أولياء أمور مطابقون" : "No matching parents"}
              placeholder={
                parentsQuery.loading
                  ? isArabic
                    ? "جارٍ تحميل أولياء الأمور..."
                    : "Loading parents..."
                  : isArabic
                    ? "اختر ولي الأمر..."
                    : "Select parent..."
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "الاسم الأول *" : "First Name *"}
              </label>
              <input
                type="text"
                required
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder={isArabic ? "مثال: أحمد" : "e.g. Ahmad"}
                className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "اسم العائلة *" : "Last Name *"}
              </label>
              <input
                type="text"
                required
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder={isArabic ? "مثال: محمود" : "e.g. Mahmoud"}
                className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
              />
              <p className="mt-1 text-xs text-muted">
                {isArabic
                  ? "يُعبّأ تلقائياً عند اختيار ولي الأمر ويمكن تعديله"
                  : "Auto-filled from selected parent (editable)"}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "تاريخ الميلاد" : "Date of Birth"}
              </label>
              <input
                type="date"
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "الجنس" : "Gender"}
              </label>
              <SelectDropdown
                value={gender}
                options={genderOptions}
                onChange={setGender}
                placeholder={isArabic ? "اختر الجنس..." : "Select gender..."}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "الصف (اختياري)" : "Class (Optional)"}
              </label>
              <SelectDropdown
                value={groupId}
                options={classOptions}
                onChange={setGroupId}
                placeholder={isArabic ? "بدون صف حالياً" : "No class assigned"}
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "الحالة" : "Status"}
              </label>
              <SelectDropdown
                value={status}
                options={statusOptions}
                onChange={(val) => setStatus(val as ChildStatus)}
              />
            </div>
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
                    ? "إضافة الطفل"
                    : "Add Child"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
