"use client";

import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { programsService } from "@/services/programs.service";
import type { ClassProgram, ProgramClassroomSummary } from "@/types";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { getTodayDateString } from "./scheduleHelpers";

interface ProgramFormModalProps {
  open: boolean;
  program: ClassProgram | null;
  classrooms: ProgramClassroomSummary[];
  defaultClassroomId?: string;
  onClose: () => void;
  onSaved: (saved: ClassProgram) => void;
}

interface ProgramFormContentProps {
  program: ClassProgram | null;
  classrooms: ProgramClassroomSummary[];
  defaultClassroomId?: string;
  onClose: () => void;
  onSaved: (saved: ClassProgram) => void;
}

export function ProgramFormModal({
  open,
  program,
  classrooms,
  defaultClassroomId,
  onClose,
  onSaved,
}: ProgramFormModalProps) {
  if (!open) return null;

  return (
    <ProgramFormContent
      key={program ? `prog-edit-${program.id}` : `prog-new-${defaultClassroomId ?? "all"}`}
      program={program}
      classrooms={classrooms}
      defaultClassroomId={defaultClassroomId}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function ProgramFormContent({
  program,
  classrooms,
  defaultClassroomId,
  onClose,
  onSaved,
}: ProgramFormContentProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const isEdit = Boolean(program);

  const [name, setName] = useState(program?.name ?? "");
  const [description, setDescription] = useState(program?.description ?? "");
  const [classroomId, setClassroomId] = useState(
    program?.classroom?.id ?? defaultClassroomId ?? classrooms[0]?.id ?? ""
  );
  const [startDate, setStartDate] = useState(
    program?.startDate ?? getTodayDateString()
  );
  const [endDate, setEndDate] = useState(
    program?.endDate ?? getTodayDateString()
  );
  const [isActive, setIsActive] = useState(program ? program.isActive : true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, saving]);

  const classroomOptions = [
    { value: "", label: isArabic ? "اختر الصف..." : "Select class..." },
    ...classrooms.map((c) => ({ value: c.id, label: c.name })),
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();

    if (!trimmedName) {
      setError(isArabic ? "اسم البرنامج مطلوب" : "Program name is required");
      return;
    }
    if (!classroomId) {
      setError(isArabic ? "يرجى اختيار الصف" : "Please select a class");
      return;
    }
    if (!startDate || !endDate) {
      setError(
        isArabic ? "تاريخ البداية والنهاية مطلوبان" : "Start and end dates are required"
      );
      return;
    }
    if (startDate > endDate) {
      setError(
        isArabic
          ? "تاريخ البداية لا يمكن أن يكون بعد تاريخ النهاية"
          : "Start date cannot be after end date"
      );
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const saved = program
        ? await programsService.updateProgram(program.id, {
            name: trimmedName,
            description: description.trim(),
            classroomId,
            startDate,
            endDate,
            isActive,
          })
        : await programsService.createProgram({
            name: trimmedName,
            description: description.trim() || undefined,
            classroomId,
            startDate,
            endDate,
            isActive,
          });
      onSaved(saved);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر حفظ البرنامج"
            : "Failed to save program"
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
                ? "تعديل البرنامج"
                : "Edit Program"
              : isArabic
                ? "إضافة برنامج جديد"
                : "Add New Program"}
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

          <div>
            <label
              htmlFor="prog-name"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              {isArabic ? "اسم البرنامج" : "Program Name"}
            </label>
            <input
              id="prog-name"
              type="text"
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={saving}
              placeholder={
                isArabic ? "مثال: البرنامج الصيفي - براعم" : "e.g. Summer Program"
              }
              className="h-11 w-full rounded-xl border border-line bg-page/40 px-3.5 text-sm text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-ink">
              {isArabic ? "الصف" : "Class"}
            </label>
            <div className={saving ? "pointer-events-none opacity-60" : ""}>
              <SelectDropdown
                value={classroomId}
                onChange={setClassroomId}
                options={classroomOptions}
                className="w-full"
                triggerClassName="h-11 bg-page/40 font-semibold"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="prog-start"
                className="mb-1.5 block text-sm font-semibold text-ink"
              >
                {isArabic ? "تاريخ البداية" : "Start Date"}
              </label>
              <input
                id="prog-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                disabled={saving}
                className="h-11 w-full rounded-xl border border-line bg-page/40 px-3 text-sm font-semibold text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="prog-end"
                className="mb-1.5 block text-sm font-semibold text-ink"
              >
                {isArabic ? "تاريخ النهاية" : "End Date"}
              </label>
              <input
                id="prog-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                disabled={saving}
                className="h-11 w-full rounded-xl border border-line bg-page/40 px-3 text-sm font-semibold text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="prog-desc"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              {isArabic ? "الوصف (اختياري)" : "Description (optional)"}
            </label>
            <textarea
              id="prog-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={saving}
              placeholder={
                isArabic
                  ? "أهداف البرنامج أو ملاحظات عامة للأهل..."
                  : "Program goals or general notes..."
              }
              className="w-full resize-y rounded-xl border border-line bg-page/40 p-3 text-sm leading-relaxed text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-page/50 px-3.5 py-2.5 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              disabled={saving}
              className="size-4 accent-primary"
            />
            <span>
              {isArabic ? "برنامج فعّال (نشط حالياً)" : "Active Program"}
            </span>
          </label>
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
                ? "إنشاء البرنامج"
                : "Create Program"}
          </button>
        </div>
      </form>
    </div>
  );
}
