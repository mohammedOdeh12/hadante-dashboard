"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  ClipboardList,
  Frown,
  Meh,
  Minus,
  Moon,
  Pencil,
  Plus,
  Smile,
  Thermometer,
  X,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { childrenService } from "@/services/children.service";
import { dailyReportsService } from "@/services/dailyReports.service";
import { SelectDropdown, type SelectOption } from "@/components/ui/SelectDropdown";
import type { ChildDailyReport, ChildDailyReportMeals, ChildMood } from "@/types";
import {
  MOOD_OPTIONS,
  getTodayDateString,
  normalizeMealKey,
} from "./reportHelpers";

interface DailyReportFormModalProps {
  open: boolean;
  report: ChildDailyReport | null;
  onClose: () => void;
  onSaved: () => void;
}

function renderMoodIcon(mood: ChildMood) {
  switch (mood) {
    case "happy":
      return <Smile className="size-4" />;
    case "calm":
      return <Meh className="size-4" />;
    case "tired":
      return <Moon className="size-4" />;
    case "fussy":
      return <Frown className="size-4" />;
    case "sick":
      return <Thermometer className="size-4" />;
  }
}

export function DailyReportFormModal({
  open,
  report,
  onClose,
  onSaved,
}: DailyReportFormModalProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const isEdit = Boolean(report);

  const [childId, setChildId] = useState(report?.child.id ?? "");
  const [date, setDate] = useState(report?.date || getTodayDateString());
  const [mood, setMood] = useState<ChildMood>(report?.mood ?? "happy");

  const [breakfast, setBreakfast] = useState(normalizeMealKey(report?.meals?.breakfast));
  const [lunch, setLunch] = useState(normalizeMealKey(report?.meals?.lunch));
  const [snack, setSnack] = useState(normalizeMealKey(report?.meals?.snack));

  const [napStartTime, setNapStartTime] = useState(report?.napStartTime ?? "");
  const [napEndTime, setNapEndTime] = useState(report?.napEndTime ?? "");
  const [diaperChanges, setDiaperChanges] = useState<number>(report?.diaperChanges ?? 0);
  const [activities, setActivities] = useState(report?.activities ?? "");
  const [notes, setNotes] = useState(report?.notes ?? "");
  const [suppliesNeeded, setSuppliesNeeded] = useState(report?.suppliesNeeded ?? "");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const childrenQuery = useAsync(async () => {
    if (!open || isEdit) return [];
    const list = await childrenService.list();
    return list.map(
      (c): SelectOption => ({
        value: String(c.id),
        label: `${c.firstName} ${c.lastName}`.trim(),
        subtitle: c.classroom?.name || c.parent?.name || undefined,
      })
    );
  }, [open, isEdit]);

  const baseMealOptions = useMemo<SelectOption[]>(
    () => [
      { value: "", label: isArabic ? "غير مسجّل" : "Not recorded" },
      { value: "all", label: isArabic ? "أكل الكل" : "Ate all", dotClass: "bg-present" },
      { value: "half", label: isArabic ? "أكل النصف" : "Ate half", dotClass: "bg-stat-orange" },
      { value: "none", label: isArabic ? "لم يأكل" : "Did not eat", dotClass: "bg-absent" },
    ],
    [isArabic]
  );

  function buildMealOptions(current: string): SelectOption[] {
    if (!current || baseMealOptions.some((o) => o.value === current)) {
      return baseMealOptions;
    }
    return [...baseMealOptions, { value: current, label: current }];
  }

  const quickSupplies = useMemo(
    () =>
      isArabic
        ? ["حفاضات", "مناديل مبللة", "غيار ملابس", "حليب", "زجاجة ماء"]
        : ["Diapers", "Wet wipes", "Extra clothes", "Milk", "Water bottle"],
    [isArabic]
  );

  function appendSupply(item: string) {
    setSuppliesNeeded((prev) => {
      const current = prev.trim();
      if (!current) return item;
      if (current.includes(item)) return current;
      return `${current}، ${item}`;
    });
  }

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

    if (!isEdit && !childId) {
      setErrorMessage(isArabic ? "يرجى اختيار الطفل" : "Please select a child");
      return;
    }

    if (!date) {
      setErrorMessage(isArabic ? "يرجى تحديد تاريخ التقرير" : "Please select a date");
      return;
    }

    if (napStartTime && napEndTime && napStartTime >= napEndTime) {
      setErrorMessage(
        isArabic
          ? "وقت بداية القيلولة يجب أن يكون قبل وقت النهاية"
          : "Nap start time must be before end time"
      );
      return;
    }

    // الحفاظ على أي مفاتيح وجبات إضافية إن كانت موجودة مسبقاً
    const mealsPayload: ChildDailyReportMeals = {};
    if (report?.meals) {
      for (const [k, v] of Object.entries(report.meals)) {
        if (k !== "breakfast" && k !== "lunch" && k !== "snack" && v) {
          mealsPayload[k] = v;
        }
      }
    }
    if (breakfast) mealsPayload.breakfast = breakfast;
    if (lunch) mealsPayload.lunch = lunch;
    if (snack) mealsPayload.snack = snack;

    setSubmitting(true);
    try {
      if (isEdit && report) {
        await dailyReportsService.update(report.id, {
          date,
          mood,
          meals: mealsPayload,
          napStartTime: napStartTime.trim() || null,
          napEndTime: napEndTime.trim() || null,
          diaperChanges: Math.max(0, Number(diaperChanges) || 0),
          activities,
          notes,
          suppliesNeeded,
        });
      } else {
        await dailyReportsService.create({
          childId,
          date,
          mood,
          meals: Object.keys(mealsPayload).length > 0 ? mealsPayload : undefined,
          napStartTime: napStartTime.trim() || undefined,
          napEndTime: napEndTime.trim() || undefined,
          diaperChanges: Math.max(0, Number(diaperChanges) || 0),
          activities,
          notes,
          suppliesNeeded,
        });
      }
      onSaved();
    } catch (err) {
      setErrorMessage(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "حدث خطأ أثناء حفظ التقرير اليومي"
            : "Failed to save daily report"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="daily-report-modal-title"
      className="fixed inset-0 z-100 flex items-center justify-center p-4"
    >
      <div
        onClick={() => !submitting && onClose()}
        aria-hidden="true"
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-200"
      />

      <div className="relative z-10 max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
              {isEdit ? <Pencil className="size-5" /> : <ClipboardList className="size-5" />}
            </span>
            <div>
              <h2 id="daily-report-modal-title" className="text-xl font-bold text-ink">
                {isEdit
                  ? isArabic
                    ? "تعديل التقرير اليومي"
                    : "Edit Daily Report"
                  : isArabic
                    ? "إضافة تقرير يومي جديد"
                    : "New Daily Report"}
              </h2>
              <p className="text-xs text-muted">
                {isEdit
                  ? `${report?.child.name}${report?.classroom ? ` • ${report.classroom.name}` : ""}`
                  : isArabic
                    ? "تسجيل حالة الطفل ووجباته ونومه والأنشطة اليومية"
                    : "Record child's mood, meals, nap time, and daily activities"}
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* الطفل والتاريخ */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "الطفل *" : "Child *"}
              </label>
              {isEdit ? (
                <div className="flex h-11 items-center rounded-xl border border-line bg-page px-3.5 text-sm font-bold text-ink">
                  {report?.child.name}
                </div>
              ) : (
                <SelectDropdown
                  value={childId}
                  options={childrenQuery.data ?? []}
                  onChange={setChildId}
                  disabled={childrenQuery.loading}
                  searchable
                  searchPlaceholder={isArabic ? "ابحث باسم الطفل..." : "Search child..."}
                  emptyText={isArabic ? "لا يوجد أطفال مطابقون" : "No matching children"}
                  placeholder={
                    childrenQuery.loading
                      ? isArabic
                        ? "جارٍ تحميل الأطفال..."
                        : "Loading children..."
                      : isArabic
                        ? "اختر الطفل..."
                        : "Select child..."
                  }
                />
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "التاريخ *" : "Date *"}
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
              />
            </div>
          </div>

          {/* الحالة المزاجية */}
          <div>
            <label className="mb-2 block text-sm font-bold text-ink">
              {isArabic ? "الحالة المزاجية" : "Mood"}
            </label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {MOOD_OPTIONS.map((option) => {
                const selected = mood === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    onClick={() => setMood(option.value)}
                    className={`flex items-center justify-center gap-1.5 rounded-xl border px-2.5 py-2.5 text-xs font-bold transition-all ${
                      selected
                        ? option.selectedClasses
                        : "border-line bg-page text-muted hover:border-ink/20 hover:text-ink"
                    }`}
                  >
                    {renderMoodIcon(option.value)}
                    <span className="truncate">
                      {isArabic ? option.labelAr : option.labelEn}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* الوجبات */}
          <div className="rounded-xl border border-line bg-page/50 p-4">
            <h3 className="mb-3 text-sm font-bold text-ink">
              {isArabic ? "تفاصيل الوجبات" : "Meals"}
            </h3>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-muted">
                  {isArabic ? "الفطور" : "Breakfast"}
                </label>
                <SelectDropdown
                  value={breakfast}
                  options={buildMealOptions(breakfast)}
                  onChange={setBreakfast}
                  triggerClassName="h-10 bg-white text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-muted">
                  {isArabic ? "الغداء" : "Lunch"}
                </label>
                <SelectDropdown
                  value={lunch}
                  options={buildMealOptions(lunch)}
                  onChange={setLunch}
                  triggerClassName="h-10 bg-white text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-muted">
                  {isArabic ? "وجبة خفيفة" : "Snack"}
                </label>
                <SelectDropdown
                  value={snack}
                  options={buildMealOptions(snack)}
                  onChange={setSnack}
                  triggerClassName="h-10 bg-white text-sm"
                />
              </div>
            </div>
          </div>

          {/* القيلولة وتغيير الحفاض */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "بداية القيلولة" : "Nap Start"}
              </label>
              <input
                type="time"
                value={napStartTime}
                onChange={(e) => setNapStartTime(e.target.value)}
                className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "نهاية القيلولة" : "Nap End"}
              </label>
              <input
                type="time"
                value={napEndTime}
                onChange={(e) => setNapEndTime(e.target.value)}
                className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "تغيير الحفاض / الحمام" : "Diaper / Potty"}
              </label>
              <div className="flex h-11 items-center justify-between rounded-xl border border-line bg-page px-2">
                <button
                  type="button"
                  onClick={() => setDiaperChanges((v) => Math.max(0, v - 1))}
                  aria-label="Decrease"
                  className="flex size-8 items-center justify-center rounded-lg bg-white text-ink shadow-xs transition-colors hover:bg-primary-soft hover:text-primary"
                >
                  <Minus className="size-4" />
                </button>
                <span className="text-base font-bold text-ink" dir="ltr">
                  {diaperChanges}
                </span>
                <button
                  type="button"
                  onClick={() => setDiaperChanges((v) => v + 1)}
                  aria-label="Increase"
                  className="flex size-8 items-center justify-center rounded-lg bg-white text-ink shadow-xs transition-colors hover:bg-primary-soft hover:text-primary"
                >
                  <Plus className="size-4" />
                </button>
              </div>
            </div>
          </div>

          {/* الأنشطة */}
          <div>
            <label className="mb-1.5 block text-sm font-bold text-ink">
              {isArabic ? "الأنشطة التي شارك فيها" : "Activities"}
            </label>
            <textarea
              rows={2}
              value={activities}
              onChange={(e) => setActivities(e.target.value)}
              placeholder={
                isArabic
                  ? "مثال: الرسم بالألوان، اللعب بالمكعبات، وقت القصص..."
                  : "e.g. Painting, building blocks, story time..."
              }
              className="w-full rounded-xl border border-line bg-page p-3 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
            />
          </div>

          {/* ملاحظات المعلمة */}
          <div>
            <label className="mb-1.5 block text-sm font-bold text-ink">
              {isArabic ? "ملاحظات عامة لولي الأمر" : "Teacher Notes"}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                isArabic
                  ? "أي ملاحظات حول تفاعل الطفل أو صحته اليوم..."
                  : "Any notes about the child's day or interaction..."
              }
              className="w-full rounded-xl border border-line bg-page p-3 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
            />
          </div>

          {/* مستلزمات مطلوبة من الأهل */}
          <div>
            <label className="mb-1.5 block text-sm font-bold text-ink">
              {isArabic ? "مستلزمات مطلوبة من الأهل (اختياري)" : "Supplies Needed (Optional)"}
            </label>
            <input
              type="text"
              value={suppliesNeeded}
              onChange={(e) => setSuppliesNeeded(e.target.value)}
              placeholder={
                isArabic
                  ? "مثال: حفاضات، مناديل مبللة، غيار ملابس..."
                  : "e.g. Diapers, wet wipes, extra clothes..."
              }
              className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {quickSupplies.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => appendSupply(item)}
                  className="rounded-lg border border-line bg-page px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary"
                >
                  + {item}
                </button>
              ))}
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
                    ? "حفظ التقرير"
                    : "Save Report"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
