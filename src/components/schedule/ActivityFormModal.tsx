"use client";

import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { programsService } from "@/services/programs.service";
import type {
  ClassProgram,
  ClassProgramActivity,
  ProgramDayKey,
} from "@/types";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { ALL_WEEK_DAYS } from "./scheduleHelpers";

interface ActivityFormModalProps {
  open: boolean;
  activity: ClassProgramActivity | null;
  programs: ClassProgram[];
  defaultProgramId?: string;
  defaultDayOfWeek?: ProgramDayKey;
  onClose: () => void;
  onSaved: (saved: ClassProgramActivity) => void;
}

interface ActivityFormContentProps {
  activity: ClassProgramActivity | null;
  programs: ClassProgram[];
  defaultProgramId?: string;
  defaultDayOfWeek?: ProgramDayKey;
  onClose: () => void;
  onSaved: (saved: ClassProgramActivity) => void;
}

export function ActivityFormModal({
  open,
  activity,
  programs,
  defaultProgramId,
  defaultDayOfWeek,
  onClose,
  onSaved,
}: ActivityFormModalProps) {
  if (!open) return null;

  return (
    <ActivityFormContent
      key={
        activity
          ? `act-edit-${activity.id}`
          : `act-new-${defaultProgramId ?? "none"}-${defaultDayOfWeek ?? "sunday"}`
      }
      activity={activity}
      programs={programs}
      defaultProgramId={defaultProgramId}
      defaultDayOfWeek={defaultDayOfWeek}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function ActivityFormContent({
  activity,
  programs,
  defaultProgramId,
  defaultDayOfWeek,
  onClose,
  onSaved,
}: ActivityFormContentProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const isEdit = Boolean(activity);

  const [classProgramId, setClassProgramId] = useState(
    activity?.classProgram?.id ?? defaultProgramId ?? programs[0]?.id ?? ""
  );
  const [name, setName] = useState(activity?.name ?? "");
  const [dayOfWeek, setDayOfWeek] = useState<ProgramDayKey>(
    activity?.dayOfWeek ?? defaultDayOfWeek ?? "sunday"
  );
  const [startTime, setStartTime] = useState(activity?.startTime ?? "09:00");
  const [endTime, setEndTime] = useState(activity?.endTime ?? "10:00");
  const [description, setDescription] = useState(activity?.description ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, saving]);

  const programOptions = [
    { value: "", label: isArabic ? "اختر البرنامج..." : "Select program..." },
    ...programs.map((p) => ({
      value: p.id,
      label: p.classroom ? `${p.name} — ${p.classroom.name}` : p.name,
    })),
  ];

  const dayOptions = ALL_WEEK_DAYS.map((d) => ({
    value: d.key,
    label: isArabic ? d.labelAr : d.labelEn,
  }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedName = name.trim();

    if (!classProgramId) {
      setError(isArabic ? "يرجى اختيار البرنامج" : "Please select a program");
      return;
    }
    if (!trimmedName) {
      setError(isArabic ? "اسم النشاط مطلوب" : "Activity name is required");
      return;
    }
    if (!startTime || !endTime) {
      setError(
        isArabic ? "وقت البداية والنهاية مطلوبان" : "Start and end times are required"
      );
      return;
    }
    if (startTime >= endTime) {
      setError(
        isArabic
          ? "وقت البداية يجب أن يكون قبل وقت النهاية"
          : "Start time must be before end time"
      );
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const saved = activity
        ? await programsService.updateActivity(activity.id, {
            classProgramId,
            name: trimmedName,
            dayOfWeek,
            startTime,
            endTime,
            description: description.trim(),
          })
        : await programsService.createActivity({
            classProgramId,
            name: trimmedName,
            dayOfWeek,
            startTime,
            endTime,
            description: description.trim() || undefined,
          });
      onSaved(saved);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر حفظ النشاط"
            : "Failed to save activity"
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
                ? "تعديل النشاط"
                : "Edit Activity"
              : isArabic
                ? "إضافة نشاط للجدول"
                : "Add Weekly Activity"}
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
            <label className="mb-1.5 block text-sm font-semibold text-ink">
              {isArabic ? "البرنامج الدراسي" : "Class Program"}
            </label>
            <div className={saving ? "pointer-events-none opacity-60" : ""}>
              <SelectDropdown
                value={classProgramId}
                onChange={setClassProgramId}
                options={programOptions}
                className="w-full"
                triggerClassName="h-11 bg-page/40 font-semibold"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="act-name"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              {isArabic ? "اسم النشاط" : "Activity Name"}
            </label>
            <input
              id="act-name"
              type="text"
              maxLength={150}
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={saving}
              placeholder={
                isArabic ? "مثال: حصة الرسم والتلوين" : "e.g. Drawing & Painting"
              }
              className="h-11 w-full rounded-xl border border-line bg-page/40 px-3.5 text-sm text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-ink">
              {isArabic ? "اليوم" : "Day of Week"}
            </label>
            <div className={saving ? "pointer-events-none opacity-60" : ""}>
              <SelectDropdown
                value={dayOfWeek}
                onChange={(val) => setDayOfWeek(val as ProgramDayKey)}
                options={dayOptions}
                className="w-full"
                triggerClassName="h-11 bg-page/40 font-semibold"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="act-start"
                className="mb-1.5 block text-sm font-semibold text-ink"
              >
                {isArabic ? "وقت البداية" : "Start Time"}
              </label>
              <input
                id="act-start"
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                disabled={saving}
                className="h-11 w-full rounded-xl border border-line bg-page/40 px-3 text-sm font-semibold text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="act-end"
                className="mb-1.5 block text-sm font-semibold text-ink"
              >
                {isArabic ? "وقت النهاية" : "End Time"}
              </label>
              <input
                id="act-end"
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                disabled={saving}
                className="h-11 w-full rounded-xl border border-line bg-page/40 px-3 text-sm font-semibold text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="act-desc"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              {isArabic ? "تفاصيل النشاط (اختياري)" : "Details (optional)"}
            </label>
            <textarea
              id="act-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={saving}
              placeholder={
                isArabic
                  ? "الأدوات المطلوبة أو وصف مختصر لما سيتعلمه الطفل..."
                  : "Brief description or materials needed..."
              }
              className="w-full resize-y rounded-xl border border-line bg-page/40 p-3 text-sm leading-relaxed text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
            />
          </div>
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
                ? "إضافة النشاط"
                : "Add Activity"}
          </button>
        </div>
      </form>
    </div>
  );
}
