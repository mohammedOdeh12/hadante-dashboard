"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Baby,
  Bot,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  Lightbulb,
  Loader2,
  Package,
  RefreshCw,
  Sparkles,
  TrendingUp,
  Utensils,
  X,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { dailyReportsService } from "@/services/dailyReports.service";
import type { AiFollowUpLevel, AiLikelihood, ChildDailyReport } from "@/types";
import { formatMealValue, getMealLabel, getMoodMeta } from "./reportHelpers";

interface DailyReportDetailsModalProps {
  report: ChildDailyReport | null;
  onClose: () => void;
  onEdit: (report: ChildDailyReport) => void;
  onUpdated?: (report: ChildDailyReport) => void;
}

interface DailyReportDetailsContentProps {
  report: ChildDailyReport;
  onClose: () => void;
  onEdit: (report: ChildDailyReport) => void;
  onUpdated?: (report: ChildDailyReport) => void;
}

function getFollowUpMeta(level: AiFollowUpLevel) {
  switch (level) {
    case "attention":
      return {
        labelAr: "يحتاج انتباه ومتابعة",
        labelEn: "Needs Attention",
        classes: "border-absent/30 bg-red-50 text-absent",
      };
    case "watch":
      return {
        labelAr: "يُنصح بالمراقبة",
        labelEn: "Watch Closely",
        classes: "border-amber-200 bg-amber-50 text-stat-orange",
      };
    default:
      return {
        labelAr: "متابعة طبيعية",
        labelEn: "Normal",
        classes: "border-emerald-200 bg-emerald-50 text-present",
      };
  }
}

function getLikelihoodMeta(likelihood: AiLikelihood) {
  switch (likelihood) {
    case "high":
      return {
        labelAr: "احتمال مرتفع",
        labelEn: "High",
        classes: "bg-red-50 text-absent",
      };
    case "medium":
      return {
        labelAr: "احتمال متوسط",
        labelEn: "Medium",
        classes: "bg-amber-50 text-stat-orange",
      };
    default:
      return {
        labelAr: "احتمال منخفض",
        labelEn: "Low",
        classes: "bg-page text-muted",
      };
  }
}

function formatGeneratedAt(
  value: string | null | undefined,
  isArabic: boolean
): string | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleString(isArabic ? "ar-JO" : "en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DailyReportDetailsModal({
  report,
  onClose,
  onEdit,
  onUpdated,
}: DailyReportDetailsModalProps) {
  if (!report) return null;

  return (
    <DailyReportDetailsContent
      key={report.id}
      report={report}
      onClose={onClose}
      onEdit={onEdit}
      onUpdated={onUpdated}
    />
  );
}

function DailyReportDetailsContent({
  report,
  onClose,
  onEdit,
  onUpdated,
}: DailyReportDetailsContentProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";

  const [liveReport, setLiveReport] = useState<ChildDailyReport | null>(null);
  const [editedSummary, setEditedSummary] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [approving, setApproving] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiSuccess, setAiSuccess] = useState<string | null>(null);

  const detailsQuery = useAsync(async () => {
    return await dailyReportsService.getById(report.id);
  }, [report.id]);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const fetched =
    detailsQuery.data && detailsQuery.data.id === report.id
      ? detailsQuery.data
      : null;

  const data = liveReport ?? fetched ?? report;
  const currentAiSummary = data.aiSummary ?? "";
  const summaryDraft = editedSummary ?? currentAiSummary;

  const moodMeta = getMoodMeta(data.mood);
  const mealEntries = data.meals
    ? Object.entries(data.meals).filter(([, v]) => Boolean(v))
    : [];

  const insights = data.aiInsights ?? null;
  const hasAiResult = Boolean(data.aiSummary || insights);
  const isApproved = Boolean(data.isAiApproved);
  const summaryChanged = summaryDraft.trim() !== currentAiSummary.trim();
  const canApprove =
    Boolean(summaryDraft.trim()) && (!isApproved || summaryChanged);
  const followUpMeta = insights ? getFollowUpMeta(insights.followUpLevel) : null;
  const generatedLabel = formatGeneratedAt(data.aiGeneratedAt, isArabic);

  async function handleGenerateAi() {
    setAnalyzing(true);
    setAiError(null);
    setAiSuccess(null);
    try {
      const updated = await dailyReportsService.analyzeWithAi(data.id);
      setLiveReport(updated);
      setEditedSummary(null);
      setAiSuccess(
        isArabic
          ? "تم توليد التحليل الذكي كمسودة. راجعه وعدّله عند الحاجة قبل اعتماده للأهل."
          : "AI analysis generated as a draft. Review and edit before approving for parents."
      );
      onUpdated?.(updated);
    } catch (err) {
      setAiError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر توليد التحليل الذكي حالياً"
            : "Failed to generate AI analysis"
      );
    } finally {
      setAnalyzing(false);
    }
  }

  async function handleApproveAi() {
    const trimmed = summaryDraft.trim();
    if (!trimmed) {
      setAiError(
        isArabic
          ? "ملخص التقرير للأهل لا يمكن أن يكون فارغاً"
          : "Parent summary cannot be empty"
      );
      return;
    }

    setApproving(true);
    setAiError(null);
    setAiSuccess(null);
    try {
      const updated = await dailyReportsService.approveAiSummary(data.id, trimmed);
      setLiveReport(updated);
      setEditedSummary(null);
      setAiSuccess(
        isArabic
          ? "تم اعتماد التحليل الذكي وأصبح ظاهراً لولي الأمر بالكامل."
          : "AI analysis approved and is now visible to parents."
      );
      onUpdated?.(updated);
    } catch (err) {
      setAiError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر اعتماد التحليل الذكي"
            : "Failed to approve AI summary"
      );
    } finally {
      setApproving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-100 flex items-center justify-center p-4"
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
      />

      <div className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl">
        {/* رأس المودال */}
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft font-bold text-primary">
              {(data.child.firstName?.[0] ?? data.child.name[0] ?? "C").toUpperCase()}
            </span>
            <div>
              <h2 className="text-xl font-bold text-ink">{data.child.name}</h2>
              <p className="flex items-center gap-2 text-xs text-muted">
                <span className="inline-flex items-center gap-1" dir="ltr">
                  <Calendar className="size-3.5" />
                  {data.date}
                </span>
                {data.classroom && <span>• {data.classroom.name}</span>}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-muted hover:bg-page hover:text-ink"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* الملخص السريع: المزاج، القيلولة، الحفاض */}
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-page p-3.5">
            <p className="text-xs text-muted">{isArabic ? "المزاج" : "Mood"}</p>
            <span
              className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold ${moodMeta.badgeClasses}`}
            >
              <span className={`size-1.5 rounded-full ${moodMeta.dotClass}`} />
              {isArabic ? moodMeta.labelAr : moodMeta.labelEn}
            </span>
          </div>

          <div className="rounded-xl bg-page p-3.5">
            <p className="flex items-center gap-1 text-xs text-muted">
              <Clock className="size-3.5" />
              {isArabic ? "القيلولة" : "Nap Time"}
            </p>
            <p className="mt-1 text-sm font-bold text-ink" dir="ltr">
              {data.napStartTime || data.napEndTime
                ? `${data.napStartTime ?? "—"} - ${data.napEndTime ?? "—"}`
                : "—"}
            </p>
          </div>

          <div className="rounded-xl bg-page p-3.5">
            <p className="flex items-center gap-1 text-xs text-muted">
              <Baby className="size-3.5" />
              {isArabic ? "تغيير الحفاض" : "Diaper Changes"}
            </p>
            <p className="mt-1 text-sm font-bold text-ink">{data.diaperChanges}</p>
          </div>
        </div>

        {/* الوجبات */}
        <div className="mt-4 rounded-xl border border-line p-4">
          <h3 className="mb-2.5 flex items-center gap-2 text-sm font-bold text-ink">
            <Utensils className="size-4 text-primary" />
            {isArabic ? "الوجبات" : "Meals"}
          </h3>
          {mealEntries.length === 0 ? (
            <p className="text-sm text-muted">
              {isArabic ? "لم يتم تسجيل وجبات لهذا اليوم" : "No meals recorded"}
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-3">
              {mealEntries.map(([key, value]) => (
                <div key={key} className="rounded-lg bg-page p-2.5 text-sm">
                  <p className="text-xs text-muted">{getMealLabel(key, isArabic)}</p>
                  <p className="mt-0.5 font-bold text-ink">
                    {formatMealValue(value, isArabic)}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* الأنشطة والملاحظات */}
        {(data.activities || data.notes) && (
          <div className="mt-4 space-y-3 rounded-xl border border-line p-4 text-sm">
            {data.activities && (
              <div>
                <p className="mb-1 flex items-center gap-1.5 text-xs font-bold text-muted">
                  <Sparkles className="size-3.5 text-primary" />
                  {isArabic ? "الأنشطة" : "Activities"}
                </p>
                <p className="whitespace-pre-line text-ink">{data.activities}</p>
              </div>
            )}

            {data.notes && (
              <div className={data.activities ? "border-t border-line pt-3" : ""}>
                <p className="mb-1 flex items-center gap-1.5 text-xs font-bold text-muted">
                  <FileText className="size-3.5 text-primary" />
                  {isArabic ? "ملاحظات المعلمة" : "Teacher Notes"}
                </p>
                <p className="whitespace-pre-line text-ink">{data.notes}</p>
              </div>
            )}
          </div>
        )}

        {/* مستلزمات مطلوبة */}
        {data.suppliesNeeded && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-stat-orange">
            <Package className="mt-0.5 size-4 shrink-0" />
            <div>
              <p className="font-bold">
                {isArabic ? "مستلزمات مطلوبة من الأهل" : "Supplies Needed"}
              </p>
              <p className="mt-0.5 text-ink">{data.suppliesNeeded}</p>
            </div>
          </div>
        )}

        {/* قسم الذكاء الاصطناعي */}
        <div className="mt-5 rounded-2xl border border-primary/20 bg-primary-soft/30 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-white">
                <Bot className="size-5" />
              </span>
              <div>
                <h3 className="text-sm font-bold text-ink">
                  {isArabic
                    ? "التحليل الذكي والتوقعات (AI)"
                    : "AI Analysis & Insights"}
                </h3>
                <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                  {hasAiResult ? (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-bold ${
                        isApproved
                          ? "bg-emerald-50 text-present"
                          : "bg-amber-50 text-stat-orange"
                      }`}
                    >
                      <CheckCircle2 className="size-3" />
                      {isApproved
                        ? isArabic
                          ? "معتمد للأهل"
                          : "Approved for Parents"
                        : isArabic
                          ? "مسودة — بانتظار الاعتماد"
                          : "Draft — Pending Approval"}
                    </span>
                  ) : (
                    <span className="text-muted">
                      {isArabic ? "لم يُولّد تحليل بعد" : "Not analyzed yet"}
                    </span>
                  )}

                  {generatedLabel && (
                    <span className="text-muted">• {generatedLabel}</span>
                  )}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGenerateAi}
              disabled={analyzing || approving}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 text-xs font-bold text-white transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {analyzing ? (
                <>
                  <Loader2 className="size-3.5 animate-spin" />
                  {isArabic ? "جاري التحليل..." : "Analyzing..."}
                </>
              ) : hasAiResult ? (
                <>
                  <RefreshCw className="size-3.5" />
                  {isArabic ? "إعادة التحليل" : "Regenerate"}
                </>
              ) : (
                <>
                  <Sparkles className="size-3.5" />
                  {isArabic ? "توليد تحليل AI" : "Generate AI Analysis"}
                </>
              )}
            </button>
          </div>

          {aiError && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-absent/30 bg-red-50 px-3 py-2.5 text-xs font-medium text-absent">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <span>{aiError}</span>
            </div>
          )}

          {aiSuccess && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs font-medium text-present">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              <span>{aiSuccess}</span>
            </div>
          )}

          {!hasAiResult ? (
            <p className="mt-3 rounded-xl bg-white/80 p-3 text-xs leading-relaxed text-muted">
              {isArabic
                ? "اضغط على «توليد تحليل AI» لإنشاء ملخص مخصّص للأهل مع أنماط وتوقعات مبنية على سجل الطفل. يبقى التحليل كمسودة داخلية ولا يظهر في تطبيق الأهل إلا بعد مراجعتك واعتمادك."
                : "Click “Generate AI Analysis” to create a parent summary and insights based on the child’s recent reports. Nothing is shown to parents until you review and approve it."}
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {/* مستوى المتابعة وملاحظة الثقة */}
              {insights && followUpMeta && (
                <div className="rounded-xl border border-line bg-white p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-muted">
                      {isArabic ? "مستوى المتابعة المقترح" : "Follow-up Level"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${followUpMeta.classes}`}
                    >
                      {isArabic ? followUpMeta.labelAr : followUpMeta.labelEn}
                    </span>
                  </div>
                  {insights.confidenceNote && (
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      {insights.confidenceNote}
                    </p>
                  )}
                </div>
              )}

              {/* الملخص القابل للتعديل للأهل */}
              <div className="rounded-xl border border-line bg-white p-3">
                <label
                  htmlFor="ai-summary-textarea"
                  className="mb-1.5 block text-xs font-bold text-ink"
                >
                  {isArabic
                    ? "ملخص التقرير للأهل (قابل للتعديل قبل الاعتماد)"
                    : "Parent Summary (editable before approval)"}
                </label>
                <textarea
                  id="ai-summary-textarea"
                  rows={4}
                  value={summaryDraft}
                  onChange={(e) => setEditedSummary(e.target.value)}
                  disabled={analyzing || approving}
                  placeholder={
                    isArabic
                      ? "اكتب أو راجع الملخص الذي سيظهر لولي الأمر..."
                      : "Review or edit the summary visible to parents..."
                  }
                  className="w-full resize-y rounded-xl border border-line bg-page/50 p-3 text-sm leading-relaxed text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
                />

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] text-muted">
                    {isArabic
                      ? "عند الاعتماد يظهر الملخص والتحليل الكامل في تطبيق الأهل."
                      : "Once approved, the full summary and insights appear in the parent app."}
                  </p>
                  <button
                    type="button"
                    onClick={handleApproveAi}
                    disabled={analyzing || approving || !canApprove}
                    className={`inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-bold transition-colors disabled:cursor-not-allowed ${
                      isApproved && !summaryChanged
                        ? "border border-emerald-200 bg-emerald-50 text-present opacity-90"
                        : "bg-present text-white hover:bg-present/90 disabled:opacity-50"
                    }`}
                  >
                    {approving ? (
                      <>
                        <Loader2 className="size-3.5 animate-spin" />
                        {isArabic ? "جاري الاعتماد..." : "Approving..."}
                      </>
                    ) : isApproved && !summaryChanged ? (
                      <>
                        <CheckCircle2 className="size-3.5" />
                        {isArabic ? "معتمد للأهل" : "Approved"}
                      </>
                    ) : isApproved && summaryChanged ? (
                      <>
                        <CheckCircle2 className="size-3.5" />
                        {isArabic
                          ? "حفظ التعديل واعتماد للأهل"
                          : "Save & Approve"}
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="size-3.5" />
                        {isArabic ? "اعتماد للأهل" : "Approve for Parents"}
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* أبرز الإيجابيات */}
              {insights && insights.highlights.length > 0 && (
                <div className="rounded-xl border border-line bg-white p-3">
                  <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-ink">
                    <Sparkles className="size-3.5 text-primary" />
                    {isArabic ? "أبرز الإيجابيات" : "Highlights"}
                  </h4>
                  <ul className="space-y-1.5 text-xs text-ink">
                    {insights.highlights.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-present" />
                        <span className="leading-relaxed">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* الأنماط والتوقعات */}
              {insights && insights.patternsAndPredictions.length > 0 && (
                <div className="rounded-xl border border-line bg-white p-3">
                  <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-ink">
                    <TrendingUp className="size-3.5 text-primary" />
                    {isArabic
                      ? "الأنماط والتوقعات"
                      : "Patterns & Predictions"}
                  </h4>
                  <div className="space-y-2">
                    {insights.patternsAndPredictions.map((item, idx) => {
                      const likelihoodMeta = getLikelihoodMeta(item.likelihood);
                      return (
                        <div
                          key={idx}
                          className="rounded-lg bg-page p-2.5 text-xs"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <p className="font-bold text-ink">
                              {item.observation}
                            </p>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${likelihoodMeta.classes}`}
                            >
                              {isArabic
                                ? likelihoodMeta.labelAr
                                : likelihoodMeta.labelEn}
                            </span>
                          </div>
                          {item.basis && (
                            <p className="mt-1 text-muted">{item.basis}</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* توصيات المنزل */}
              {insights && insights.homeRecommendations.length > 0 && (
                <div className="rounded-xl border border-line bg-white p-3">
                  <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold text-ink">
                    <Lightbulb className="size-3.5 text-stat-orange" />
                    {isArabic ? "توصيات للمنزل" : "Home Recommendations"}
                  </h4>
                  <ul className="space-y-1.5 text-xs text-ink">
                    {insights.homeRecommendations.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-stat-orange" />
                        <span className="leading-relaxed">{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* أزرار التذييل */}
        <div className="mt-5 flex justify-end gap-2.5 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page"
          >
            {isArabic ? "إغلاق" : "Close"}
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onEdit(data);
            }}
            className="h-10 rounded-xl bg-primary px-5 text-sm font-bold text-white hover:bg-primary/90"
          >
            {isArabic ? "تعديل التقرير" : "Edit Report"}
          </button>
        </div>
      </div>
    </div>
  );
}
