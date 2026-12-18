"use client";

import { useMemo, useState } from "react";
import {
  Baby,
  Brain,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Hand,
  MessageCircle,
  NotebookPen,
  Pencil,
  Plus,
  Shapes,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { useDebounce } from "@/hooks/useDebounce";
import { weeklyObservationService } from "@/services/weeklyObservation.service";
import type {
  ChildWeeklyObservation,
  WeeklyObservationClassroomSummary,
  WeeklyObservationOptions,
} from "@/types";
import { LoadingBox } from "@/components/dashboard/LoadingBox";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchInput } from "@/components/ui/SearchInput";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { WeeklyObservationFormModal } from "./WeeklyObservationFormModal";
import {
  addDays,
  getCompletedSkillsCount,
  getCurrentNurseryWeek,
} from "./weeklyObservationHelpers";

const EMPTY_OPTIONS: WeeklyObservationOptions = {
  socialSkills: [],
  cognitiveSkills: [],
  motorSkills: [],
  languageSkills: [],
};

export function WeeklyNotesView() {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const currentWeek = useMemo(() => getCurrentNurseryWeek(), []);

  const [search, setSearch] = useState("");
  const [classroomFilter, setClassroomFilter] = useState("");
  const [childFilter, setChildFilter] = useState("");
  const [weekStartFilter, setWeekStartFilter] = useState("");
  const debouncedSearch = useDebounce(search);

  const [formModal, setFormModal] = useState<{
    open: boolean;
    observation: ChildWeeklyObservation | null;
  }>({ open: false, observation: null });

  const [noteToView, setNoteToView] = useState<ChildWeeklyObservation | null>(null);
  const [noteToDelete, setNoteToDelete] = useState<ChildWeeklyObservation | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const optionsQuery = useAsync(() => weeklyObservationService.getOptions(), []);
  const classroomsQuery = useAsync(() => weeklyObservationService.listClassrooms(), []);
  const childrenQuery = useAsync(() => weeklyObservationService.listChildren(), []);
  const observationsQuery = useAsync(
    () =>
      weeklyObservationService.list({
        classroomId: classroomFilter || undefined,
        childId: childFilter || undefined,
        weekStartDate: weekStartFilter || undefined,
      }),
    [classroomFilter, childFilter, weekStartFilter]
  );

  const skillOptions = optionsQuery.data ?? EMPTY_OPTIONS;
  const allObservations = useMemo(
    () => observationsQuery.data ?? [],
    [observationsQuery.data]
  );
  const childrenList = useMemo(() => childrenQuery.data ?? [], [childrenQuery.data]);

  const classrooms = useMemo(() => {
    const map = new Map<string, WeeklyObservationClassroomSummary>();
    for (const c of classroomsQuery.data ?? []) map.set(c.id, c);
    for (const obs of allObservations) {
      if (obs.classroom && !map.has(obs.classroom.id)) {
        map.set(obs.classroom.id, obs.classroom);
      }
    }
    return Array.from(map.values());
  }, [classroomsQuery.data, allObservations]);

  const filteredObservations = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return allObservations;
    return allObservations.filter((obs) => {
      const haystack = [
        obs.child.name,
        obs.classroom?.name ?? "",
        obs.socialSkills ?? "",
        obs.cognitiveSkills ?? "",
        obs.motorSkills ?? "",
        obs.languageSkills ?? "",
        obs.generalNotes,
        obs.weekStartDate,
        obs.weekEndDate,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [allObservations, debouncedSearch]);

  const completeCount = filteredObservations.filter(
    (obs) => getCompletedSkillsCount(obs) === 4
  ).length;
  const currentWeekCount = filteredObservations.filter(
    (obs) => obs.weekStartDate === currentWeek.start
  ).length;
  const uniqueChildrenCount = new Set(
    filteredObservations.map((obs) => obs.child.id)
  ).size;

  const classroomOptions = useMemo(
    () => [
      { value: "", label: isArabic ? "جميع الصفوف" : "All classes" },
      ...classrooms.map((c) => ({ value: c.id, label: c.name })),
    ],
    [classrooms, isArabic]
  );

  const childOptions = useMemo(
    () => [
      { value: "", label: isArabic ? "جميع الأطفال" : "All children" },
      ...childrenList.map((c) => ({ value: c.id, label: c.name })),
    ],
    [childrenList, isArabic]
  );

  function shiftWeek(days: number) {
    const base = weekStartFilter || currentWeek.start;
    setWeekStartFilter(addDays(base, days));
  }

  async function handleConfirmDelete() {
    if (!noteToDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await weeklyObservationService.remove(noteToDelete.id);
      if (noteToView?.id === noteToDelete.id) setNoteToView(null);
      setNoteToDelete(null);
      observationsQuery.reload();
    } catch (err) {
      setNoteToDelete(null);
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر حذف الملاحظة الأسبوعية"
            : "Failed to delete weekly note"
      );
    } finally {
      setDeleting(false);
    }
  }

  const skillMeta = [
    {
      key: "socialSkills" as const,
      label: isArabic ? "الاجتماعية" : "Social",
      icon: Users,
      badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    {
      key: "cognitiveSkills" as const,
      label: isArabic ? "الإدراكية" : "Cognitive",
      icon: Brain,
      badge: "bg-sky-50 text-sky-700 border-sky-200",
    },
    {
      key: "motorSkills" as const,
      label: isArabic ? "الحركية" : "Motor",
      icon: Hand,
      badge: "bg-amber-50 text-amber-700 border-amber-200",
    },
    {
      key: "languageSkills" as const,
      label: isArabic ? "اللغوية" : "Language",
      icon: MessageCircle,
      badge: "bg-purple-50 text-purple-700 border-purple-200",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            {isArabic ? "الملاحظات الأسبوعية" : "Weekly Notes"}
          </h1>
          <p className="mt-1 text-muted">
            {isArabic
              ? "تقييم تطوّر الأطفال أسبوعياً في المهارات الاجتماعية والإدراكية والحركية واللغوية"
              : "Track children's weekly social, cognitive, motor, and language development"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormModal({ open: true, observation: null })}
          className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-base font-bold text-white shadow-md transition-colors hover:bg-primary/90 active:scale-95"
        >
          {isArabic ? "إضافة ملاحظة" : "New Weekly Note"}
                    <Plus className="size-5" />

        </button>
      </div>

      {/* بطاقات الملخص */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <NotebookPen className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "إجمالي التقييمات" : "Total Notes"}
            </p>
            <p className="text-2xl font-bold text-ink">{filteredObservations.length}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-present">
            <CheckCircle2 className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "مكتملة (4/4)" : "Completed (4/4)"}
            </p>
            <p className="text-2xl font-bold text-ink">{completeCount}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <Calendar className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "هذا الأسبوع" : "This Week"}
            </p>
            <p className="text-2xl font-bold text-ink">{currentWeekCount}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
            <Baby className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "الأطفال المقيَّمون" : "Evaluated Children"}
            </p>
            <p className="text-2xl font-bold text-ink">{uniqueChildrenCount}</p>
          </div>
        </div>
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

      {/* شريط البحث والفلاتر */}
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={
              isArabic
                ? "ابحث باسم الطفل، الصف، المهارة، أو الملاحظات..."
                : "Search by child, class, skill, or notes..."
            }
            className="min-w-56 flex-1 lg:max-w-sm"
          />

          <SelectDropdown
            value={classroomFilter}
            onChange={setClassroomFilter}
            options={classroomOptions}
            className="min-w-40"
            triggerClassName="h-12 bg-white font-semibold"
          />

          <SelectDropdown
            value={childFilter}
            onChange={setChildFilter}
            options={childOptions}
            className="min-w-40"
            triggerClassName="h-12 bg-white font-semibold"
          />

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => shiftWeek(-7)}
              title={isArabic ? "الأسبوع السابق" : "Previous week"}
              className="flex h-12 w-10 items-center justify-center rounded-xl border border-line bg-page text-ink hover:border-primary/40"
            >
              <ChevronRight className="size-4 ltr:rotate-180" />
            </button>
            <input
              type="date"
              value={weekStartFilter}
              onChange={(e) => setWeekStartFilter(e.target.value)}
              className="h-12 rounded-xl border border-line bg-page px-3 text-sm font-semibold text-ink outline-none focus:border-primary focus:bg-white"
            />
            <button
              type="button"
              onClick={() => shiftWeek(7)}
              title={isArabic ? "الأسبوع التالي" : "Next week"}
              className="flex h-12 w-10 items-center justify-center rounded-xl border border-line bg-page text-ink hover:border-primary/40"
            >
              <ChevronLeft className="size-4 ltr:rotate-180" />
            </button>

            <button
              type="button"
              onClick={() => setWeekStartFilter(currentWeek.start)}
              className="h-12 rounded-xl border border-line px-3 text-xs font-bold text-primary hover:bg-primary-soft/50"
            >
              {isArabic ? "هذا الأسبوع" : "This week"}
            </button>

            {weekStartFilter && (
              <button
                type="button"
                onClick={() => setWeekStartFilter("")}
                className="h-12 rounded-xl border border-line px-3 text-xs font-bold text-muted hover:bg-page hover:text-ink"
              >
                {isArabic ? "الكل" : "All"}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* شبكة البطاقات */}
      {observationsQuery.error || !observationsQuery.data ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
          <LoadingBox
            error={observationsQuery.error}
            onRetry={observationsQuery.reload}
          />
        </div>
      ) : filteredObservations.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white py-16 text-center shadow-sm">
          <p className="text-muted">
            {isArabic
              ? "لا توجد ملاحظات أسبوعية مطابقة حالياً"
              : "No weekly notes found"}
          </p>
        </div>
      ) : (
        <div
          className={`grid gap-4 md:grid-cols-2 xl:grid-cols-3 ${
            observationsQuery.loading
              ? "opacity-60 transition-opacity"
              : "transition-opacity"
          }`}
        >
          {filteredObservations.map((obs) => {
            const completed = getCompletedSkillsCount(obs);

            return (
              <article
                key={obs.id}
                className="flex flex-col rounded-2xl border border-line bg-white p-5 shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-bold text-ink">
                      {obs.child.name}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                      {obs.classroom && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-page px-2 py-0.5 font-semibold text-ink">
                          <Shapes className="size-3 text-primary" />
                          {obs.classroom.name}
                        </span>
                      )}
                      <span
                        dir="ltr"
                        className="inline-flex items-center gap-1 font-semibold"
                      >
                        <Calendar className="size-3.5" />
                        {obs.weekStartDate} → {obs.weekEndDate}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      completed === 4
                        ? "bg-emerald-50 text-present"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {completed}/4
                  </span>
                </div>

                {/* ملخص المهارات */}
                <div className="mt-4 space-y-2 flex-1">
                  {skillMeta.map((domain) => {
                    const value = obs[domain.key];
                    const Icon = domain.icon;
                    return (
                      <div
                        key={domain.key}
                        className={`rounded-xl border px-3 py-2 text-xs ${
                          value
                            ? domain.badge
                            : "border-dashed border-line bg-page/40 text-muted"
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-bold">
                          <Icon className="size-3.5 shrink-0" />
                          <span>{domain.label}</span>
                        </div>
                        <p className="mt-0.5 line-clamp-1 font-medium opacity-90">
                          {value || (isArabic ? "غير مقيَّم بعد" : "Not assessed yet")}
                        </p>
                      </div>
                    );
                  })}

                  {obs.generalNotes && (
                    <p className="line-clamp-2 rounded-xl bg-page px-3 py-2 text-xs leading-relaxed text-ink">
                      {obs.generalNotes}
                    </p>
                  )}
                </div>

                {/* الإجراءات */}
                <div className="mt-4 flex items-center justify-end gap-1 border-t border-line pt-3 text-muted">
                  <button
                    type="button"
                    onClick={() => setNoteToView(obs)}
                    title={isArabic ? "عرض التفاصيل" : "View details"}
                    className="rounded-lg p-1.5 transition-colors hover:bg-primary-soft hover:text-primary"
                  >
                    <Eye className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormModal({ open: true, observation: obs })}
                    title={isArabic ? "تعديل" : "Edit"}
                    className="rounded-lg p-1.5 transition-colors hover:bg-page hover:text-ink"
                  >
                    <Pencil className="size-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setNoteToDelete(obs)}
                    title={isArabic ? "حذف" : "Delete"}
                    className="rounded-lg p-1.5 transition-colors hover:bg-red-50 hover:text-absent"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* مودال الإضافة والتعديل */}
      <WeeklyObservationFormModal
        open={formModal.open}
        observation={formModal.observation}
        childrenList={childrenList}
        options={skillOptions}
        defaultChildId={childFilter || undefined}
        defaultWeekStartDate={weekStartFilter || undefined}
        onClose={() => setFormModal({ open: false, observation: null })}
        onSaved={() => {
          setFormModal({ open: false, observation: null });
          observationsQuery.reload();
        }}
      />

      {/* مودال عرض التفاصيل الكاملة */}
      {noteToView && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-100 flex items-center justify-center p-4"
        >
          <div
            onClick={() => setNoteToView(null)}
            aria-hidden="true"
            className="fixed inset-0 bg-black/55 backdrop-blur-xs"
          />

          <div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
              <div>
                <h2 className="text-lg font-bold text-ink">{noteToView.child.name}</h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                  {noteToView.classroom && (
                    <span className="font-semibold text-primary">
                      {noteToView.classroom.name}
                    </span>
                  )}
                  <span dir="ltr">
                    • {noteToView.weekStartDate} → {noteToView.weekEndDate}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setNoteToView(null)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-muted hover:bg-page hover:text-ink"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              {skillMeta.map((domain) => {
                const value = noteToView[domain.key];
                const Icon = domain.icon;
                return (
                  <div
                    key={domain.key}
                    className={`rounded-xl border p-3.5 text-sm ${
                      value
                        ? domain.badge
                        : "border-dashed border-line bg-page/40 text-muted"
                    }`}
                  >
                    <div className="flex items-center gap-2 font-bold">
                      <Icon className="size-4 shrink-0" />
                      <span>{domain.label}</span>
                    </div>
                    <p className="mt-1.5 leading-relaxed">
                      {value || (isArabic ? "غير مقيَّم" : "Not assessed")}
                    </p>
                  </div>
                );
              })}

              {noteToView.generalNotes && (
                <div className="rounded-xl border border-line bg-page p-4">
                  <p className="text-xs font-bold text-muted">
                    {isArabic
                      ? "ملاحظات وتوصيات المعلمة"
                      : "Teacher Notes & Recommendations"}
                  </p>
                  <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-ink">
                    {noteToView.generalNotes}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-line pt-4">
              <button
                type="button"
                onClick={() => {
                  const target = noteToView;
                  setNoteToView(null);
                  setNoteToDelete(target);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-absent/30 bg-red-50 px-4 text-xs font-bold text-absent hover:bg-red-100"
              >
                <Trash2 className="size-4" />
                {isArabic ? "حذف" : "Delete"}
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = noteToView;
                  setNoteToView(null);
                  setFormModal({ open: true, observation: target });
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-white hover:bg-primary/90"
              >
                <Pencil className="size-4" />
                {isArabic ? "تعديل" : "Edit"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* تأكيد الحذف */}
      <ConfirmDialog
        open={Boolean(noteToDelete)}
        variant="danger"
        icon={<Trash2 className="size-6" strokeWidth={2} />}
        title={isArabic ? "حذف الملاحظة الأسبوعية" : "Delete Weekly Note"}
        description={
          noteToDelete
            ? isArabic
              ? `هل أنت متأكد من حذف تقييم "${noteToDelete.child.name}" للأسبوع (${noteToDelete.weekStartDate} → ${noteToDelete.weekEndDate})؟`
              : `Are you sure you want to delete the weekly note for "${noteToDelete.child.name}" (${noteToDelete.weekStartDate} → ${noteToDelete.weekEndDate})?`
            : ""
        }
        confirmLabel={isArabic ? "حذف" : "Delete"}
        cancelLabel={isArabic ? "إلغاء" : "Cancel"}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setNoteToDelete(null)}
      />
    </div>
  );
}
