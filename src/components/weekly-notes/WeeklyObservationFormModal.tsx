"use client";

import { useEffect, useState } from "react";
import {
  Brain,
  Hand,
  Loader2,
  MessageCircle,
  Users,
  X,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { weeklyObservationService } from "@/services/weeklyObservation.service";
import type {
  ChildWeeklyObservation,
  WeeklyObservationChildSummary,
  WeeklyObservationOptions,
} from "@/types";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { addDays, getCurrentNurseryWeek } from "./weeklyObservationHelpers";

interface WeeklyObservationFormModalProps {
  open: boolean;
  observation: ChildWeeklyObservation | null;
  childrenList: WeeklyObservationChildSummary[];
  options: WeeklyObservationOptions;
  defaultChildId?: string;
  defaultWeekStartDate?: string;
  onClose: () => void;
  onSaved: () => void;
}

export function WeeklyObservationFormModal(props: WeeklyObservationFormModalProps) {
  if (!props.open) return null;

  return (
    <WeeklyObservationFormContent
      key={
        props.observation
          ? `obs-edit-${props.observation.id}`
          : `obs-new-${props.defaultChildId ?? "all"}-${props.defaultWeekStartDate ?? "current"}`
      }
      {...props}
    />
  );
}

function WeeklyObservationFormContent({
  observation,
  childrenList,
  options,
  defaultChildId,
  defaultWeekStartDate,
  onClose,
  onSaved,
}: WeeklyObservationFormModalProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const isEdit = Boolean(observation);

  const currentWeek = getCurrentNurseryWeek();
  const initialStart =
    observation?.weekStartDate ?? (defaultWeekStartDate || currentWeek.start);
  const initialEnd =
    observation?.weekEndDate ??
    (defaultWeekStartDate ? addDays(defaultWeekStartDate, 4) : currentWeek.end);

  const [childId, setChildId] = useState(
    observation?.child.id ?? defaultChildId ?? childrenList[0]?.id ?? ""
  );
  const [weekStartDate, setWeekStartDate] = useState(initialStart);
  const [weekEndDate, setWeekEndDate] = useState(initialEnd);
  const [socialSkills, setSocialSkills] = useState(observation?.socialSkills ?? "");
  const [cognitiveSkills, setCognitiveSkills] = useState(
    observation?.cognitiveSkills ?? ""
  );
  const [motorSkills, setMotorSkills] = useState(observation?.motorSkills ?? "");
  const [languageSkills, setLanguageSkills] = useState(observation?.languageSkills ?? "");
  const [generalNotes, setGeneralNotes] = useState(observation?.generalNotes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, saving]);

  const childOptions = [
    { value: "", label: isArabic ? "اختر الطفل..." : "Select child..." },
    ...childrenList.map((c) => ({
      value: c.id,
      label: c.classroom ? `${c.name} — ${c.classroom.name}` : c.name,
    })),
  ];

  const makeSkillOptions = (values: string[]) => [
    { value: "", label: isArabic ? "— غير محدد —" : "— Not set —" },
    ...values.map((v) => ({ value: v, label: v })),
  ];

  const optionsMissing =
    options.socialSkills.length === 0 &&
    options.cognitiveSkills.length === 0 &&
    options.motorSkills.length === 0 &&
    options.languageSkills.length === 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!isEdit && !childId) {
      setError(isArabic ? "يرجى اختيار الطفل" : "Please select a child");
      return;
    }
    if (!weekStartDate || !weekEndDate) {
      setError(
        isArabic
          ? "يرجى تحديد تاريخ بداية ونهاية الأسبوع"
          : "Please select week start and end dates"
      );
      return;
    }
    if (weekStartDate >= weekEndDate) {
      setError(
        isArabic
          ? "تاريخ بداية الأسبوع يجب أن يكون قبل تاريخ النهاية"
          : "Week start date must be before end date"
      );
      return;
    }

    setSaving(true);
    setError(null);
    try {
      if (observation) {
        await weeklyObservationService.update(observation.id, {
          weekStartDate,
          weekEndDate,
          socialSkills: socialSkills || null,
          cognitiveSkills: cognitiveSkills || null,
          motorSkills: motorSkills || null,
          languageSkills: languageSkills || null,
          generalNotes: generalNotes.trim(),
        });
      } else {
        await weeklyObservationService.create({
          childId,
          weekStartDate,
          weekEndDate,
          socialSkills: socialSkills || null,
          cognitiveSkills: cognitiveSkills || null,
          motorSkills: motorSkills || null,
          languageSkills: languageSkills || null,
          generalNotes: generalNotes.trim(),
        });
      }
      onSaved();
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر حفظ الملاحظة الأسبوعية"
            : "Failed to save weekly note"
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
        className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-line pb-4">
          <h2 className="text-xl font-bold text-ink">
            {isEdit
              ? isArabic
                ? "تعديل الملاحظة الأسبوعية"
                : "Edit Weekly Note"
              : isArabic
                ? "إضافة ملاحظة أسبوعية"
                : "Add Weekly Note"}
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

          {optionsMissing && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-800">
              {isArabic
                ? "تعذر تحميل خيارات القوائم من السيرفر — تأكد من تسجيل مسار الملاحظات الأسبوعية في الباك إند."
                : "Skill options could not be loaded from the server."}
            </div>
          )}

          {/* الطفل */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-ink">
              {isArabic ? "الطفل" : "Child"}
            </label>
            {isEdit && observation ? (
              <div className="flex h-11 items-center justify-between rounded-xl border border-line bg-page/60 px-3.5 text-sm font-semibold text-ink">
                <span>{observation.child.name}</span>
                {observation.classroom && (
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs text-muted">
                    {observation.classroom.name}
                  </span>
                )}
              </div>
            ) : (
              <div className={saving ? "pointer-events-none opacity-60" : ""}>
                <SelectDropdown
                  value={childId}
                  onChange={setChildId}
                  options={childOptions}
                  className="w-full"
                  triggerClassName="h-11 bg-page/40 font-semibold"
                />
              </div>
            )}
          </div>

          {/* تواريخ الأسبوع */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="obs-week-start"
                className="mb-1.5 block text-sm font-semibold text-ink"
              >
                {isArabic ? "بداية الأسبوع (الأحد)" : "Week Start Date"}
              </label>
              <input
                id="obs-week-start"
                type="date"
                value={weekStartDate}
                disabled={saving}
                onChange={(e) => {
                  const nextStart = e.target.value;
                  setWeekStartDate(nextStart);
                  if (!isEdit && nextStart) {
                    setWeekEndDate(addDays(nextStart, 4));
                  }
                }}
                className="h-11 w-full rounded-xl border border-line bg-page/40 px-3 text-sm font-semibold text-ink outline-none focus:border-primary focus:bg-white disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="obs-week-end"
                className="mb-1.5 block text-sm font-semibold text-ink"
              >
                {isArabic ? "نهاية الأسبوع (الخميس)" : "Week End Date"}
              </label>
              <input
                id="obs-week-end"
                type="date"
                value={weekEndDate}
                disabled={saving}
                onChange={(e) => setWeekEndDate(e.target.value)}
                className="h-11 w-full rounded-xl border border-line bg-page/40 px-3 text-sm font-semibold text-ink outline-none focus:border-primary focus:bg-white disabled:opacity-60"
              />
            </div>
          </div>

          {/* حقول المهارات الأربعة */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className={saving ? "pointer-events-none opacity-60" : ""}>
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                <Users className="size-4 text-emerald-600" />
                {isArabic ? "المهارات الاجتماعية" : "Social Skills"}
              </label>
              <SelectDropdown
                value={socialSkills}
                onChange={setSocialSkills}
                options={makeSkillOptions(options.socialSkills)}
                className="w-full"
                triggerClassName="min-h-11 h-auto py-2 bg-page/40 text-start text-xs font-medium"
              />
            </div>

            <div className={saving ? "pointer-events-none opacity-60" : ""}>
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                <Brain className="size-4 text-sky-600" />
                {isArabic ? "المهارات الإدراكية" : "Cognitive Skills"}
              </label>
              <SelectDropdown
                value={cognitiveSkills}
                onChange={setCognitiveSkills}
                options={makeSkillOptions(options.cognitiveSkills)}
                className="w-full"
                triggerClassName="min-h-11 h-auto py-2 bg-page/40 text-start text-xs font-medium"
              />
            </div>

            <div className={saving ? "pointer-events-none opacity-60" : ""}>
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                <Hand className="size-4 text-amber-600" />
                {isArabic ? "المهارات الحركية" : "Motor Skills"}
              </label>
              <SelectDropdown
                value={motorSkills}
                onChange={setMotorSkills}
                options={makeSkillOptions(options.motorSkills)}
                className="w-full"
                triggerClassName="min-h-11 h-auto py-2 bg-page/40 text-start text-xs font-medium"
              />
            </div>

            <div className={saving ? "pointer-events-none opacity-60" : ""}>
              <label className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-ink">
                <MessageCircle className="size-4 text-purple-600" />
                {isArabic ? "المهارات اللغوية" : "Language Skills"}
              </label>
              <SelectDropdown
                value={languageSkills}
                onChange={setLanguageSkills}
                options={makeSkillOptions(options.languageSkills)}
                className="w-full"
                triggerClassName="min-h-11 h-auto py-2 bg-page/40 text-start text-xs font-medium"
              />
            </div>
          </div>

          {/* الملاحظات العامة */}
          <div>
            <label
              htmlFor="obs-notes"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              {isArabic
                ? "ملاحظات وتوصيات المعلمة (اختياري)"
                : "Teacher Notes & Recommendations (optional)"}
            </label>
            <textarea
              id="obs-notes"
              rows={4}
              value={generalNotes}
              onChange={(e) => setGeneralNotes(e.target.value)}
              disabled={saving}
              placeholder={
                isArabic
                  ? "اكتب ملاحظات وتوصيات إضافية لولي الأمر حول تطوّر الطفل هذا الأسبوع..."
                  : "Write additional notes and recommendations for parents..."
              }
              className="w-full resize-y rounded-xl border border-line bg-page/40 p-3 text-sm leading-relaxed text-ink outline-none focus:border-primary focus:bg-white disabled:opacity-60"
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
                ? "حفظ الملاحظة"
                : "Save Note"}
          </button>
        </div>
      </form>
    </div>
  );
}
