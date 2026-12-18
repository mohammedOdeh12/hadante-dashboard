"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Baby,
  CheckCircle2,
  ClipboardList,
  Clock,
  Eye,
  Package,
  Pencil,
  Plus,
  Smile,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { useDebounce } from "@/hooks/useDebounce";
import { dailyReportsService } from "@/services/dailyReports.service";
import type { ChildDailyReport, DailyReportClassroomSummary } from "@/types";
import { LoadingBox } from "@/components/dashboard/LoadingBox";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchInput } from "@/components/ui/SearchInput";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { DailyReportFormModal } from "./DailyReportForm";
import { DailyReportDetailsModal } from "./DailyReportDetailsModal";
import {
  formatMealValue,
  getMealLabel,
  getMoodMeta,
  getTodayDateString,
} from "./reportHelpers";

export function DailyReportsView() {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";

  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [classroomFilter, setClassroomFilter] = useState("");
  const debouncedSearch = useDebounce(search);

  const [formModal, setFormModal] = useState<{
    open: boolean;
    report: ChildDailyReport | null;
  }>({ open: false, report: null });

  const [reportToView, setReportToView] = useState<ChildDailyReport | null>(null);
  const [reportToDelete, setReportToDelete] = useState<ChildDailyReport | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const classroomsQuery = useAsync(() => dailyReportsService.listClassrooms());

  const reportsQuery = useAsync(
    () =>
      dailyReportsService.list({
        search: debouncedSearch,
        date: dateFilter || undefined,
        classroomId: classroomFilter || undefined,
      }),
    [debouncedSearch, dateFilter, classroomFilter]
  );

  const reports = reportsQuery.data ?? [];

  const classroomOptions = useMemo(() => {
    const map = new Map<string, DailyReportClassroomSummary>();
    for (const c of classroomsQuery.data ?? []) {
      map.set(c.id, c);
    }
    for (const r of reportsQuery.data ?? []) {
      if (r.classroom && !map.has(r.classroom.id)) {
        map.set(r.classroom.id, r.classroom);
      }
    }
    return [
      { value: "", label: isArabic ? "جميع الصفوف" : "All classes" },
      ...Array.from(map.values()).map((c) => ({ value: c.id, label: c.name })),
    ];
  }, [classroomsQuery.data, reportsQuery.data, isArabic]);

  const goodMoodCount = reports.filter(
    (r) => r.mood === "happy" || r.mood === "calm"
  ).length;
  const attentionCount = reports.filter(
    (r) => r.mood === "fussy" || r.mood === "sick"
  ).length;
  const suppliesCount = reports.filter((r) => Boolean(r.suppliesNeeded.trim())).length;

  async function handleConfirmDelete() {
    if (!reportToDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await dailyReportsService.remove(reportToDelete.id);
      setReportToDelete(null);
      reportsQuery.reload();
    } catch (err) {
      setReportToDelete(null);
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر حذف التقرير اليومي"
            : "Failed to delete daily report"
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
            {isArabic ? "التقارير اليومية" : "Daily Reports"}
          </h1>
          <p className="mt-1 text-muted">
            {isArabic
              ? "متابعة يوميات الأطفال من مزاج ووجبات وقيلولة وأنشطة ومستلزمات مطلوبة"
              : "Track daily moods, meals, naps, activities, and needed supplies"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormModal({ open: true, report: null })}
          className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-lg font-bold text-white shadow-md transition-colors hover:bg-primary/90 active:scale-95"
        >
          {isArabic ? "إضافة تقرير يومي" : "Add Report"}
                    <Plus className="size-5" />

        </button>
      </div>

      {/* بطاقات الملخص */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <ClipboardList className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "إجمالي التقارير" : "Total Reports"}
            </p>
            <p className="text-2xl font-bold text-ink">{reports.length}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-present">
            <Smile className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "سعيد / هادئ" : "Happy / Calm"}
            </p>
            <p className="text-2xl font-bold text-ink">{goodMoodCount}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-red-50 text-absent">
            <AlertTriangle className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "يحتاج متابعة" : "Needs Attention"}
            </p>
            <p className="text-2xl font-bold text-ink">{attentionCount}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-stat-orange">
            <Package className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "طلبات مستلزمات" : "Supplies Requests"}
            </p>
            <p className="text-2xl font-bold text-ink">{suppliesCount}</p>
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

      {/* شريط البحث والفلترة */}
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={
              isArabic
                ? "ابحث باسم الطفل، الصف، الأنشطة، أو المستلزمات..."
                : "Search by child, class, activities, or supplies..."
            }
            className="min-w-60 flex-1 lg:max-w-lg"
          />

          <div className="flex-1" />

          <div className="flex items-center gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label={isArabic ? "تصفية حسب التاريخ" : "Filter by date"}
              className="h-12 rounded-xl border border-line bg-white px-3.5 text-sm font-semibold text-ink outline-none transition-colors focus:border-primary"
            />
            <button
              type="button"
              onClick={() =>
                setDateFilter((prev) =>
                  prev === getTodayDateString() ? "" : getTodayDateString()
                )
              }
              className={`h-12 rounded-xl border px-3.5 text-sm font-semibold transition-colors ${
                dateFilter === getTodayDateString()
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-line bg-page text-ink hover:border-primary hover:text-primary"
              }`}
            >
              {isArabic ? "اليوم" : "Today"}
            </button>
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter("")}
                className="h-12 rounded-xl border border-line px-3 text-sm font-semibold text-muted transition-colors hover:bg-page hover:text-ink"
              >
                {isArabic ? "الكل" : "All"}
              </button>
            )}
          </div>

          <SelectDropdown
            value={classroomFilter}
            onChange={setClassroomFilter}
            options={classroomOptions}
            className="min-w-44"
            triggerClassName="h-12 bg-white font-semibold"
          />
        </div>
      </div>

      {/* جدول التقارير اليومية */}
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        {reportsQuery.error || !reportsQuery.data ? (
          <LoadingBox error={reportsQuery.error} onRetry={reportsQuery.reload} />
        ) : reportsQuery.data.length === 0 ? (
          <p className="py-16 text-center text-muted">
            {isArabic ? "لا توجد تقارير يومية مطابقة" : "No daily reports found"}
          </p>
        ) : (
          <div
            className={`overflow-x-auto ${
              reportsQuery.loading ? "opacity-60 transition-opacity" : "transition-opacity"
            }`}
          >
            <table className="w-full min-w-260 text-start">
              <thead className="bg-page text-sm text-muted">
                <tr>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "الطفل / الصف" : "Child / Class"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "التاريخ" : "Date"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "المزاج" : "Mood"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "الوجبات والقيلولة" : "Meals & Nap"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "الملاحظات / المستلزمات" : "Notes / Supplies"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "تحليل AI" : "AI Status"}
                  </th>
                  <th className="px-6 py-4 text-end font-semibold">
                    {isArabic ? "إجراءات" : "Actions"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {reportsQuery.data.map((report) => {
                  const moodMeta = getMoodMeta(report.mood);
                  const mealEntries = report.meals
                    ? Object.entries(report.meals).filter(([, v]) => Boolean(v))
                    : [];
                  const hasAi = Boolean(report.aiSummary || report.aiInsights);

                  return (
                    <tr key={report.id} className="transition-colors hover:bg-page/60">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary-soft text-sm font-bold text-primary">
                            {(
                              report.child.firstName?.[0] ??
                              report.child.name[0] ??
                              "C"
                            ).toUpperCase()}
                          </span>
                          <div>
                            <p className="font-bold text-ink">{report.child.name}</p>
                            <p className="text-xs text-muted">
                              {report.classroom?.name ?? (isArabic ? "بدون صف" : "Unassigned")}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-sm font-semibold text-ink" dir="ltr">
                        {report.date}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${moodMeta.badgeClasses}`}
                        >
                          <span className={`size-1.5 rounded-full ${moodMeta.dotClass}`} />
                          {isArabic ? moodMeta.labelAr : moodMeta.labelEn}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-xs">
                        {mealEntries.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {mealEntries.map(([key, val]) => (
                              <span
                                key={key}
                                className="rounded-md bg-page px-2 py-0.5 font-medium text-ink"
                              >
                                {getMealLabel(key, isArabic)}:{" "}
                                {formatMealValue(val, isArabic)}
                              </span>
                            ))}
                          </div>
                        )}
                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-muted">
                          {(report.napStartTime || report.napEndTime) && (
                            <span className="inline-flex items-center gap-1" dir="ltr">
                              <Clock className="size-3.5" />
                              {report.napStartTime ?? "—"} - {report.napEndTime ?? "—"}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1">
                            <Baby className="size-3.5" />
                            {report.diaperChanges}
                          </span>
                        </div>
                      </td>

                      <td className="max-w-xs px-6 py-4 text-xs">
                        {report.suppliesNeeded && (
                          <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 font-bold text-stat-orange">
                            <Package className="size-3" />
                            {report.suppliesNeeded}
                          </span>
                        )}
                        {report.activities || report.notes ? (
                          <p className="truncate text-muted">
                            {report.activities || report.notes}
                          </p>
                        ) : !report.suppliesNeeded ? (
                          <span className="text-muted">—</span>
                        ) : null}
                      </td>

                      <td className="px-6 py-4 text-xs">
                        <button
                          type="button"
                          onClick={() => setReportToView(report)}
                          className="inline-flex items-center transition-opacity hover:opacity-80"
                        >
                          {report.isAiApproved ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-bold text-present">
                              <CheckCircle2 className="size-3.5" />
                              {isArabic ? "معتمد للأهل" : "Approved"}
                            </span>
                          ) : hasAi ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 font-bold text-stat-orange">
                              <Sparkles className="size-3.5" />
                              {isArabic ? "مسودة AI" : "AI Draft"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-page px-2.5 py-1 font-semibold text-muted">
                              <Sparkles className="size-3.5" />
                              {isArabic ? "غير محلّل" : "Not analyzed"}
                            </span>
                          )}
                        </button>
                      </td>

                      <td className="px-6 py-4 text-end">
                        <div className="inline-flex items-center gap-1 text-muted">
                          <button
                            type="button"
                            onClick={() => setReportToView(report)}
                            title={isArabic ? "التحليل الذكي (AI)" : "AI Analysis"}
                            className="rounded-lg p-2 text-primary transition-colors hover:bg-primary-soft"
                          >
                            <Sparkles className="size-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setReportToView(report)}
                            title={isArabic ? "عرض التفاصيل" : "View Details"}
                            className="rounded-lg p-2 transition-colors hover:bg-page hover:text-ink"
                          >
                            <Eye className="size-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setFormModal({ open: true, report })}
                            title={isArabic ? "تعديل" : "Edit"}
                            className="rounded-lg p-2 transition-colors hover:bg-page hover:text-ink"
                          >
                            <Pencil className="size-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setReportToDelete(report)}
                            title={isArabic ? "حذف" : "Delete"}
                            className="rounded-lg p-2 transition-colors hover:bg-red-50 hover:text-absent"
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

      {/* مودال الإضافة والتعديل */}
      <DailyReportFormModal
        key={formModal.open ? `form-${formModal.report?.id ?? "new"}` : "form-closed"}
        open={formModal.open}
        report={formModal.report}
        onClose={() => setFormModal({ open: false, report: null })}
        onSaved={() => {
          setFormModal({ open: false, report: null });
          reportsQuery.reload();
        }}
      />

      {/* مودال تفاصيل التقرير + الذكاء الاصطناعي */}
      <DailyReportDetailsModal
        report={reportToView}
        onClose={() => setReportToView(null)}
        onEdit={(r) => setFormModal({ open: true, report: r })}
        onUpdated={(updated) => {
          setReportToView(updated);
          reportsQuery.reload();
        }}
      />

      {/* مودال تأكيد الحذف */}
      <ConfirmDialog
        open={Boolean(reportToDelete)}
        variant="danger"
        icon={<Trash2 className="size-6" strokeWidth={2} />}
        title={isArabic ? "حذف التقرير اليومي" : "Delete Daily Report"}
        description={
          reportToDelete
            ? isArabic
              ? `هل أنت متأكد من حذف تقرير "${reportToDelete.child.name}" بتاريخ ${reportToDelete.date}؟`
              : `Are you sure you want to delete "${reportToDelete.child.name}"'s report for ${reportToDelete.date}?`
            : ""
        }
        confirmLabel={isArabic ? "حذف" : "Delete"}
        cancelLabel={isArabic ? "إلغاء" : "Cancel"}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setReportToDelete(null)}
      />
    </div>
  );
}
