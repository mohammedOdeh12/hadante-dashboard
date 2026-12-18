"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Clock,
  LayoutGrid,
  List,
  PauseCircle,
  Pencil,
  Plus,
  Power,
  Shapes,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { useDebounce } from "@/hooks/useDebounce";
import { programsService } from "@/services/programs.service";
import type {
  ClassProgram,
  ClassProgramActivity,
  ProgramClassroomSummary,
  ProgramDayKey,
} from "@/types";
import { LoadingBox } from "@/components/dashboard/LoadingBox";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchInput } from "@/components/ui/SearchInput";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { ProgramFormModal } from "./ProgramFormModal";
import { ActivityFormModal } from "./ActivityFormModal";
import {
  ALL_WEEK_DAYS,
  WORK_WEEK_DAYS,
  formatTimeDisplay,
  getDayMeta,
  getDayOrder,
} from "./scheduleHelpers";

export function ScheduleView() {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";

  const [search, setSearch] = useState("");
  const [classroomFilter, setClassroomFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedProgramId, setSelectedProgramId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [showWeekend, setShowWeekend] = useState(false);
  const debouncedSearch = useDebounce(search);

  const [programModal, setProgramModal] = useState<{
    open: boolean;
    program: ClassProgram | null;
  }>({ open: false, program: null });

  const [activityModal, setActivityModal] = useState<{
    open: boolean;
    activity: ClassProgramActivity | null;
    defaultDay?: ProgramDayKey;
  }>({ open: false, activity: null });

  const [programToDelete, setProgramToDelete] = useState<ClassProgram | null>(null);
  const [activityToDelete, setActivityToDelete] =
    useState<ClassProgramActivity | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingProgramId, setTogglingProgramId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const classroomsQuery = useAsync(() => programsService.listClassrooms(), []);
  const programsQuery = useAsync(() => programsService.listPrograms(), []);
  const activitiesQuery = useAsync(() => programsService.listActivities(), []);

  const allPrograms = useMemo(() => programsQuery.data ?? [], [programsQuery.data]);
  const allActivities = useMemo(() => activitiesQuery.data ?? [], [activitiesQuery.data]);

  const classrooms = useMemo(() => {
    const map = new Map<string, ProgramClassroomSummary>();
    for (const c of classroomsQuery.data ?? []) {
      map.set(c.id, c);
    }
    for (const p of allPrograms) {
      if (p.classroom && !map.has(p.classroom.id)) {
        map.set(p.classroom.id, p.classroom);
      }
    }
    return Array.from(map.values());
  }, [classroomsQuery.data, allPrograms]);

  const classroomOptions = useMemo(
    () => [
      { value: "", label: isArabic ? "جميع الصفوف" : "All classes" },
      ...classrooms.map((c) => ({ value: c.id, label: c.name })),
    ],
    [classrooms, isArabic]
  );

  const statusOptions = useMemo(
    () => [
      { value: "", label: isArabic ? "جميع الحالات" : "All statuses" },
      { value: "active", label: isArabic ? "فعّال" : "Active" },
      { value: "inactive", label: isArabic ? "متوقف" : "Inactive" },
    ],
    [isArabic]
  );

  const activityCountByProgram = useMemo(() => {
    const counts = new Map<string, number>();
    for (const act of allActivities) {
      const pid = act.classProgram?.id;
      if (pid) counts.set(pid, (counts.get(pid) ?? 0) + 1);
    }
    return counts;
  }, [allActivities]);

  const filteredPrograms = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return allPrograms.filter((p) => {
      if (classroomFilter && p.classroom?.id !== classroomFilter) return false;
      if (statusFilter === "active" && !p.isActive) return false;
      if (statusFilter === "inactive" && p.isActive) return false;
      if (q) {
        const haystack = [p.name, p.description, p.classroom?.name ?? ""]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [allPrograms, classroomFilter, statusFilter, debouncedSearch]);

  // اشتقاق البرنامج المحدد بدون useEffect
  const selectedProgram =
    filteredPrograms.find((p) => p.id === selectedProgramId) ??
    filteredPrograms[0] ??
    null;

  const selectedActivities = useMemo(() => {
    if (!selectedProgram) return [];
    return allActivities
      .filter((a) => a.classProgram?.id === selectedProgram.id)
      .sort((a, b) => {
        const dayDiff = getDayOrder(a.dayOfWeek) - getDayOrder(b.dayOfWeek);
        if (dayDiff !== 0) return dayDiff;
        return a.startTime.localeCompare(b.startTime);
      });
  }, [allActivities, selectedProgram]);

  const hasWeekendActivities = selectedActivities.some(
    (a) => a.dayOfWeek === "friday" || a.dayOfWeek === "saturday"
  );

  const visibleDays =
    showWeekend || hasWeekendActivities ? ALL_WEEK_DAYS : WORK_WEEK_DAYS;

  const activitiesByDay = useMemo(() => {
    const grouped = new Map<ProgramDayKey, ClassProgramActivity[]>();
    for (const day of ALL_WEEK_DAYS) {
      grouped.set(day.key, []);
    }
    for (const act of selectedActivities) {
      const bucket = grouped.get(act.dayOfWeek);
      if (bucket) bucket.push(act);
    }
    return grouped;
  }, [selectedActivities]);

  const activeProgramsCount = allPrograms.filter((p) => p.isActive).length;

  function reloadAll() {
    programsQuery.reload();
    activitiesQuery.reload();
  }

  async function handleToggleActive(program: ClassProgram) {
    setTogglingProgramId(program.id);
    setActionError(null);
    try {
      await programsService.updateProgram(program.id, {
        isActive: !program.isActive,
      });
      programsQuery.reload();
    } catch (err) {
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر تحديث حالة البرنامج"
            : "Failed to update program status"
      );
    } finally {
      setTogglingProgramId(null);
    }
  }

  async function handleConfirmDeleteProgram() {
    if (!programToDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await programsService.deleteProgram(programToDelete.id);
      if (selectedProgramId === programToDelete.id) {
        setSelectedProgramId(null);
      }
      setProgramToDelete(null);
      reloadAll();
    } catch (err) {
      setProgramToDelete(null);
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر حذف البرنامج"
            : "Failed to delete program"
      );
    } finally {
      setDeleting(false);
    }
  }

  async function handleConfirmDeleteActivity() {
    if (!activityToDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await programsService.deleteActivity(activityToDelete.id);
      setActivityToDelete(null);
      activitiesQuery.reload();
    } catch (err) {
      setActivityToDelete(null);
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر حذف النشاط"
            : "Failed to delete activity"
      );
    } finally {
      setDeleting(false);
    }
  }

  const isLoadingInitial =
    (programsQuery.loading && !programsQuery.data) ||
    (activitiesQuery.loading && !activitiesQuery.data);
  const loadError = programsQuery.error || activitiesQuery.error;

  return (
    <div className="space-y-6">
      {/* العنوان والأزرار الرئيسية */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            {isArabic ? "البرامج والجدول الأسبوعي" : "Programs & Weekly Schedule"}
          </h1>
          <p className="mt-1 text-muted">
            {isArabic
              ? "تنظيم البرامج الدراسية لكل صف وترتيب الأنشطة الأسبوعية بأوقات واضحة"
              : "Manage class programs and organize weekly activities by day and time"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={allPrograms.length === 0}
            onClick={() =>
              setActivityModal({
                open: true,
                activity: null,
                defaultDay: "sunday",
              })
            }
            className="flex items-center gap-2 rounded-xl border border-primary bg-white px-5 py-3 text-sm font-bold text-primary shadow-sm transition-colors hover:bg-primary-soft/50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Sparkles className="size-4" />
            {isArabic ? "إضافة نشاط" : "Add Activity"}
          </button>

          <button
            type="button"
            onClick={() => setProgramModal({ open: true, program: null })}
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-primary/90 active:scale-95"
          >
            {isArabic ? "إضافة برنامج" : "Add Program"}
                        <Plus className="size-5" />

          </button>
        </div>
      </div>

      {/* بطاقات الملخص */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <BookOpen className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "إجمالي البرامج" : "Total Programs"}
            </p>
            <p className="text-2xl font-bold text-ink">{allPrograms.length}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-present">
            <CheckCircle2 className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "البرامج الفعّالة" : "Active Programs"}
            </p>
            <p className="text-2xl font-bold text-ink">{activeProgramsCount}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <CalendarDays className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "إجمالي الأنشطة" : "Total Activities"}
            </p>
            <p className="text-2xl font-bold text-ink">{allActivities.length}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-stat-orange">
            <CalendarRange className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "أنشطة البرنامج المحدد" : "Selected Program"}
            </p>
            <p className="text-2xl font-bold text-ink">
              {selectedActivities.length}
            </p>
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

      {/* المحتوى الرئيسي */}
      {loadError || isLoadingInitial ? (
        <div className="rounded-2xl border border-line bg-white shadow-sm">
          <LoadingBox error={loadError} onRetry={reloadAll} />
        </div>
      ) : (
        <>
          {/* القسم 1: اختيار وفلترة البرامج */}
          <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center gap-3 border-b border-line pb-4">
              <div className="me-auto">
                <h2 className="text-lg font-bold text-ink">
                  {isArabic ? "البرامج الدراسية" : "Class Programs"}
                </h2>
                <p className="text-xs text-muted">
                  {isArabic
                    ? "اختر برنامجاً لعرض وإدارة جدوله الأسبوعي بالأسفل"
                    : "Select a program to view and manage its weekly schedule below"}
                </p>
              </div>

              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder={
                  isArabic ? "ابحث باسم البرنامج أو الصف..." : "Search program or class..."
                }
                className="min-w-52 sm:w-64"
              />

              <SelectDropdown
                value={classroomFilter}
                onChange={setClassroomFilter}
                options={classroomOptions}
                className="min-w-40"
                triggerClassName="h-12 bg-white font-semibold"
              />

              <SelectDropdown
                value={statusFilter}
                onChange={setStatusFilter}
                options={statusOptions}
                className="min-w-36"
                triggerClassName="h-12 bg-white font-semibold"
              />
            </div>

            {filteredPrograms.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-muted">
                  {allPrograms.length === 0
                    ? isArabic
                      ? "لم يتم إضافة أي برامج دراسية بعد. ابدأ بإنشاء أول برنامج للصف."
                      : "No programs yet. Create your first class program to get started."
                    : isArabic
                      ? "لا توجد برامج مطابقة للفلاتر الحالية"
                      : "No programs match the current filters"}
                </p>
                {allPrograms.length === 0 && (
                  <button
                    type="button"
                    onClick={() => setProgramModal({ open: true, program: null })}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-primary/90"
                  >
                    <Plus className="size-4" />
                    {isArabic ? "إضافة أول برنامج" : "Create First Program"}
                  </button>
                )}
              </div>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredPrograms.map((program) => {
                  const isSelected = selectedProgram?.id === program.id;
                  const count = activityCountByProgram.get(program.id) ?? 0;

                  return (
                    <div
                      key={program.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedProgramId(program.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          setSelectedProgramId(program.id);
                        }
                      }}
                      className={`group flex cursor-pointer flex-col justify-between rounded-2xl border p-4 text-start transition-all ${
                        isSelected
                          ? "border-primary bg-primary-soft/35 shadow-sm ring-1 ring-primary/20"
                          : "border-line bg-white hover:border-primary/40 hover:bg-page/40"
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="truncate font-bold text-ink">
                              {program.name}
                            </h3>
                            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
                              <Shapes className="size-3.5 shrink-0 text-primary" />
                              <span className="truncate">
                                {program.classroom?.name ??
                                  (isArabic ? "بدون صف" : "Unassigned")}
                              </span>
                            </p>
                          </div>

                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                              program.isActive
                                ? "bg-emerald-50 text-present"
                                : "bg-page text-muted"
                            }`}
                          >
                            {program.isActive ? (
                              <CheckCircle2 className="size-3" />
                            ) : (
                              <PauseCircle className="size-3" />
                            )}
                            {program.isActive
                              ? isArabic
                                ? "فعّال"
                                : "Active"
                              : isArabic
                                ? "متوقف"
                                : "Inactive"}
                          </span>
                        </div>

                        {program.description && (
                          <p className="mt-2 line-clamp-2 text-xs text-muted">
                            {program.description}
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-3">
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted">
                          <span className="inline-flex items-center gap-1" dir="ltr">
                            <CalendarRange className="size-3.5" />
                            {program.startDate} → {program.endDate}
                          </span>
                          <span className="rounded-full bg-page px-2 py-0.5 font-bold text-ink">
                            {count} {isArabic ? "نشاط" : "activities"}
                          </span>
                        </div>

                        <div
                          className="flex items-center gap-0.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            disabled={togglingProgramId === program.id}
                            onClick={() => handleToggleActive(program)}
                            title={
                              program.isActive
                                ? isArabic
                                  ? "إيقاف البرنامج"
                                  : "Deactivate"
                                : isArabic
                                  ? "تفعيل البرنامج"
                                  : "Activate"
                            }
                            className={`rounded-lg p-1.5 transition-colors disabled:opacity-50 ${
                              program.isActive
                                ? "text-present hover:bg-emerald-50"
                                : "text-muted hover:bg-page hover:text-ink"
                            }`}
                          >
                            <Power className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setProgramModal({ open: true, program })
                            }
                            title={isArabic ? "تعديل البرنامج" : "Edit Program"}
                            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-page hover:text-ink"
                          >
                            <Pencil className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setProgramToDelete(program)}
                            title={isArabic ? "حذف البرنامج" : "Delete Program"}
                            className="rounded-lg p-1.5 text-muted transition-colors hover:bg-red-50 hover:text-absent"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* القسم 2: الجدول الأسبوعي للبرنامج المحدد */}
          {selectedProgram && (
            <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
              {/* شريط رأس الجدول */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold text-ink">
                      {isArabic ? "الجدول الأسبوعي:" : "Weekly Schedule:"}{" "}
                      <span className="text-primary">{selectedProgram.name}</span>
                    </h2>
                    {selectedProgram.classroom && (
                      <span className="rounded-full bg-primary-soft px-2.5 py-0.5 text-xs font-bold text-primary">
                        {selectedProgram.classroom.name}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-muted" dir="ltr">
                    {selectedProgram.startDate} → {selectedProgram.endDate}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* إظهار / إخفاء نهاية الأسبوع */}
                  <button
                    type="button"
                    onClick={() => setShowWeekend((prev) => !prev)}
                    className={`h-9 rounded-xl border px-3 text-xs font-bold transition-colors ${
                      showWeekend || hasWeekendActivities
                        ? "border-primary bg-primary-soft text-primary"
                        : "border-line bg-page text-muted hover:text-ink"
                    }`}
                  >
                    {isArabic ? "إظهار الجمعة والسبت" : "Show Fri & Sat"}
                  </button>

                  {/* تبديل العرض: شبكة / قائمة */}
                  <div className="inline-flex rounded-xl border border-line bg-page p-0.5">
                    <button
                      type="button"
                      onClick={() => setViewMode("grid")}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                        viewMode === "grid"
                          ? "bg-white text-primary shadow-sm"
                          : "text-muted hover:text-ink"
                      }`}
                    >
                      <LayoutGrid className="size-3.5" />
                      {isArabic ? "شبكة" : "Grid"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("list")}
                      className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                        viewMode === "list"
                          ? "bg-white text-primary shadow-sm"
                          : "text-muted hover:text-ink"
                      }`}
                    >
                      <List className="size-3.5" />
                      {isArabic ? "قائمة" : "List"}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setActivityModal({
                        open: true,
                        activity: null,
                        defaultDay: "sunday",
                      })
                    }
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-white transition-colors hover:bg-primary/90"
                  >
                    <Plus className="size-4" />
                    {isArabic ? "إضافة نشاط" : "Add Activity"}
                  </button>
                </div>
              </div>

              {/* عرض الشبكة الأسبوعية */}
              {viewMode === "grid" ? (
                <div className="mt-4 overflow-x-auto pb-1">
                  <div
                    className={`grid gap-3 ${
                      visibleDays.length === 7
                        ? "min-w-280 grid-cols-7"
                        : "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5"
                    }`}
                  >
                    {visibleDays.map((day) => {
                      const items = activitiesByDay.get(day.key) ?? [];

                      return (
                        <div
                          key={day.key}
                          className="flex min-h-56 flex-col overflow-hidden rounded-2xl border border-line bg-page/40"
                        >
                          <div className={`h-1 w-full ${day.accentBar}`} />

                          {/* رأس عمود اليوم */}
                          <div className="flex items-center justify-between border-b border-line bg-white px-3 py-2.5">
                            <div className="flex items-center gap-1.5">
                              <span className="text-sm font-bold text-ink">
                                {isArabic ? day.labelAr : day.labelEn}
                              </span>
                              <span className="rounded-full bg-page px-1.5 py-0.5 text-[10px] font-bold text-muted">
                                {items.length}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setActivityModal({
                                  open: true,
                                  activity: null,
                                  defaultDay: day.key,
                                })
                              }
                              title={
                                isArabic
                                  ? `إضافة نشاط ليوم ${day.labelAr}`
                                  : `Add activity for ${day.labelEn}`
                              }
                              className="rounded-lg p-1 text-muted transition-colors hover:bg-primary-soft hover:text-primary"
                            >
                              <Plus className="size-4" />
                            </button>
                          </div>

                          {/* الأنشطة */}
                          <div className="flex flex-1 flex-col gap-2 p-2.5">
                            {items.length === 0 ? (
                              <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line/90 p-3 text-center">
                                <p className="text-xs text-muted">
                                  {isArabic ? "لا توجد أنشطة" : "No activities"}
                                </p>
                              </div>
                            ) : (
                              items.map((act) => (
                                <div
                                  key={act.id}
                                  className="rounded-xl border border-line bg-white p-3 shadow-xs transition-colors hover:border-primary/40"
                                >
                                  <div className="flex items-center justify-between gap-1">
                                    <span
                                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${day.badgeClasses}`}
                                      dir="ltr"
                                    >
                                      <Clock className="size-3" />
                                      {formatTimeDisplay(act.startTime)} -{" "}
                                      {formatTimeDisplay(act.endTime)}
                                    </span>
                                  </div>

                                  <p className="mt-2 text-sm font-bold leading-snug text-ink">
                                    {act.name}
                                  </p>

                                  {act.description && (
                                    <p className="mt-1 line-clamp-2 text-xs text-muted">
                                      {act.description}
                                    </p>
                                  )}

                                  <div className="mt-2.5 flex items-center justify-end gap-1 border-t border-line/60 pt-2">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setActivityModal({
                                          open: true,
                                          activity: act,
                                        })
                                      }
                                      title={isArabic ? "تعديل" : "Edit"}
                                      className="rounded-md p-1 text-muted hover:bg-page hover:text-ink"
                                    >
                                      <Pencil className="size-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setActivityToDelete(act)}
                                      title={isArabic ? "حذف" : "Delete"}
                                      className="rounded-md p-1 text-muted hover:bg-red-50 hover:text-absent"
                                    >
                                      <Trash2 className="size-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                /* عرض القائمة / الجدول */
                <div className="mt-4 overflow-hidden rounded-xl border border-line">
                  {selectedActivities.length === 0 ? (
                    <p className="py-12 text-center text-muted">
                      {isArabic
                        ? "لا توجد أنشطة مضافة لهذا البرنامج بعد"
                        : "No activities added to this program yet"}
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-180 text-start">
                        <thead className="bg-page text-sm text-muted">
                          <tr>
                            <th className="px-5 py-3.5 text-start font-semibold">
                              {isArabic ? "اليوم" : "Day"}
                            </th>
                            <th className="px-5 py-3.5 text-start font-semibold">
                              {isArabic ? "الوقت" : "Time"}
                            </th>
                            <th className="px-5 py-3.5 text-start font-semibold">
                              {isArabic ? "النشاط" : "Activity"}
                            </th>
                            <th className="px-5 py-3.5 text-start font-semibold">
                              {isArabic ? "التفاصيل" : "Details"}
                            </th>
                            <th className="px-5 py-3.5 text-end font-semibold">
                              {isArabic ? "إجراءات" : "Actions"}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {selectedActivities.map((act) => {
                            const dayMeta = getDayMeta(act.dayOfWeek);
                            return (
                              <tr
                                key={act.id}
                                className="transition-colors hover:bg-page/60"
                              >
                                <td className="px-5 py-3.5">
                                  <span
                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-bold ${dayMeta.badgeClasses}`}
                                  >
                                    {isArabic ? dayMeta.labelAr : dayMeta.labelEn}
                                  </span>
                                </td>
                                <td
                                  className="px-5 py-3.5 text-sm font-semibold text-ink"
                                  dir="ltr"
                                >
                                  {formatTimeDisplay(act.startTime)} -{" "}
                                  {formatTimeDisplay(act.endTime)}
                                </td>
                                <td className="px-5 py-3.5 font-bold text-ink">
                                  {act.name}
                                </td>
                                <td className="max-w-xs px-5 py-3.5 text-xs text-muted">
                                  {act.description || "—"}
                                </td>
                                <td className="px-5 py-3.5 text-end">
                                  <div className="inline-flex items-center gap-1 text-muted">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setActivityModal({
                                          open: true,
                                          activity: act,
                                        })
                                      }
                                      title={isArabic ? "تعديل" : "Edit"}
                                      className="rounded-lg p-2 hover:bg-page hover:text-ink"
                                    >
                                      <Pencil className="size-4" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setActivityToDelete(act)}
                                      title={isArabic ? "حذف" : "Delete"}
                                      className="rounded-lg p-2 hover:bg-red-50 hover:text-absent"
                                    >
                                      <Trash2 className="size-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* مودال إضافة / تعديل البرنامج */}
      <ProgramFormModal
        open={programModal.open}
        program={programModal.program}
        classrooms={classrooms}
        defaultClassroomId={classroomFilter || undefined}
        onClose={() => setProgramModal({ open: false, program: null })}
        onSaved={(saved) => {
          setProgramModal({ open: false, program: null });
          setSelectedProgramId(saved.id);
          programsQuery.reload();
        }}
      />

      {/* مودال إضافة / تعديل النشاط */}
      <ActivityFormModal
        open={activityModal.open}
        activity={activityModal.activity}
        programs={allPrograms}
        defaultProgramId={selectedProgram?.id}
        defaultDayOfWeek={activityModal.defaultDay}
        onClose={() => setActivityModal({ open: false, activity: null })}
        onSaved={(saved) => {
          setActivityModal({ open: false, activity: null });
          if (saved.classProgram?.id) {
            setSelectedProgramId(saved.classProgram.id);
          }
          activitiesQuery.reload();
        }}
      />

      {/* تأكيد حذف البرنامج */}
      <ConfirmDialog
        open={Boolean(programToDelete)}
        variant="danger"
        icon={<Trash2 className="size-6" strokeWidth={2} />}
        title={isArabic ? "حذف البرنامج" : "Delete Program"}
        description={
          programToDelete
            ? isArabic
              ? `هل أنت متأكد من حذف البرنامج "${programToDelete.name}"؟ سيؤدي ذلك إلى حذف جميع الأنشطة المرتبطة به أيضاً.`
              : `Are you sure you want to delete "${programToDelete.name}"? All linked activities will also be deleted.`
            : ""
        }
        confirmLabel={isArabic ? "حذف" : "Delete"}
        cancelLabel={isArabic ? "إلغاء" : "Cancel"}
        loading={deleting}
        onConfirm={handleConfirmDeleteProgram}
        onCancel={() => setProgramToDelete(null)}
      />

      {/* تأكيد حذف النشاط */}
      <ConfirmDialog
        open={Boolean(activityToDelete)}
        variant="danger"
        icon={<Trash2 className="size-6" strokeWidth={2} />}
        title={isArabic ? "حذف النشاط" : "Delete Activity"}
        description={
          activityToDelete
            ? isArabic
              ? `هل أنت متأكد من حذف النشاط "${activityToDelete.name}"؟`
              : `Are you sure you want to delete "${activityToDelete.name}"?`
            : ""
        }
        confirmLabel={isArabic ? "حذف" : "Delete"}
        cancelLabel={isArabic ? "إلغاء" : "Cancel"}
        loading={deleting}
        onConfirm={handleConfirmDeleteActivity}
        onCancel={() => setActivityToDelete(null)}
      />
    </div>
  );
}
