"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertCircle, Pencil, Receipt, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { childrenService } from "@/services/children.service";
import { invoicesService } from "@/services/invoices.service";
import { SelectDropdown, type SelectOption } from "@/components/ui/SelectDropdown";
import type { ChildInvoice, InvoiceStatus, PaymentMethod } from "@/types";

interface InvoiceFormModalProps {
  open: boolean;
  invoice: ChildInvoice | null;
  onClose: () => void;
  onSaved: () => void;
}

export function InvoiceFormModal({
  open,
  invoice,
  onClose,
  onSaved,
}: InvoiceFormModalProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const isEdit = Boolean(invoice);

  const [childId, setChildId] = useState(invoice?.child?.id ?? "");
  const [title, setTitle] = useState(invoice?.title ?? "");
  const [amount, setAmount] = useState(
    invoice?.amount != null ? String(invoice.amount) : ""
  );
  const [dueDate, setDueDate] = useState(invoice?.dueDate ?? "");
  const [invoiceNumber, setInvoiceNumber] = useState(invoice?.invoiceNumber ?? "");
  const [status, setStatus] = useState<InvoiceStatus>(invoice?.status ?? "pending");
  const [paymentMethod, setPaymentMethod] = useState<string>(
    invoice?.paymentMethod ?? ""
  );
  const [notes, setNotes] = useState(invoice?.notes ?? "");

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const childrenQuery = useAsync(async () => {
    if (!open || isEdit) return [];
    const list = await childrenService.list();
    return list.map(
      (c): SelectOption => ({
        value: String(c.id),
        label: `${c.firstName} ${c.lastName}`.trim(),
        subtitle: c.parent?.name
          ? `${c.parent.name}${c.parent.phone ? ` • ${c.parent.phone}` : ""}`
          : undefined,
      })
    );
  }, [open, isEdit]);

  const statusOptions = useMemo<SelectOption[]>(
    () => [
      {
        value: "pending",
        label: isArabic ? "قيد الانتظار" : "Pending",
        dotClass: "bg-stat-orange",
      },
      {
        value: "paid",
        label: isArabic ? "مدفوعة" : "Paid",
        dotClass: "bg-present",
      },
      {
        value: "overdue",
        label: isArabic ? "متأخرة السداد" : "Overdue",
        dotClass: "bg-absent",
      },
      {
        value: "cancelled",
        label: isArabic ? "ملغاة" : "Cancelled",
        dotClass: "bg-gray-400",
      },
    ],
    [isArabic]
  );

  const paymentMethodOptions = useMemo<SelectOption[]>(
    () => [
      { value: "", label: isArabic ? "غير محدد" : "Not specified" },
      { value: "cash", label: isArabic ? "نقداً (Cash)" : "Cash" },
      { value: "cliq", label: isArabic ? "كليك (CliQ)" : "CliQ" },
      { value: "card", label: isArabic ? "بطاقة بنكية (Card)" : "Card" },
      {
        value: "bank_transfer",
        label: isArabic ? "تحويل بنكي (Bank Transfer)" : "Bank Transfer",
      },
      { value: "other", label: isArabic ? "أخرى" : "Other" },
    ],
    [isArabic]
  );

  const quickTitles = useMemo(
    () =>
      isArabic
        ? ["قسط شهري", "اشتراك فصلي", "رسوم تسجيل", "رسوم مواصلات"]
        : ["Monthly Tuition", "Term Subscription", "Registration Fee", "Transport Fee"],
    [isArabic]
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

    if (!isEdit && !childId) {
      setErrorMessage(isArabic ? "يرجى اختيار الطفل" : "Please select a child");
      return;
    }

    if (!title.trim()) {
      setErrorMessage(isArabic ? "يرجى إدخال بيان الفاتورة" : "Please enter invoice title");
      return;
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setErrorMessage(
        isArabic
          ? "قيمة الفاتورة يجب أن تكون أكبر من صفر"
          : "Invoice amount must be greater than 0"
      );
      return;
    }

    if (!dueDate) {
      setErrorMessage(
        isArabic ? "يرجى تحديد تاريخ الاستحقاق" : "Please select a due date"
      );
      return;
    }

    setSubmitting(true);
    try {
      const normalizedMethod = (paymentMethod || null) as PaymentMethod | null;

      if (isEdit && invoice) {
        await invoicesService.update(invoice.id, {
          title: title.trim(),
          amount: parsedAmount,
          dueDate,
          status,
          paymentMethod: status === "paid" ? normalizedMethod : null,
          notes,
        });
      } else {
        await invoicesService.create({
          childId,
          title: title.trim(),
          amount: parsedAmount,
          dueDate,
          invoiceNumber: invoiceNumber.trim() || undefined,
          status,
          paymentMethod: status === "paid" ? normalizedMethod : undefined,
          notes,
        });
      }
      onSaved();
    } catch (err) {
      setErrorMessage(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "حدث خطأ أثناء حفظ الفاتورة"
            : "Failed to save invoice"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="invoice-modal-title"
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
              {isEdit ? <Pencil className="size-5" /> : <Receipt className="size-5" />}
            </span>
            <div>
              <h2 id="invoice-modal-title" className="text-xl font-bold text-ink">
                {isEdit
                  ? isArabic
                    ? "تعديل الفاتورة"
                    : "Edit Invoice"
                  : isArabic
                    ? "إصدار فاتورة اشتراك جديدة"
                    : "Create Subscription Invoice"}
              </h2>
              <p className="text-xs text-muted">
                {isEdit
                  ? isArabic
                    ? `رقم الفاتورة: ${invoice?.invoiceNumber}`
                    : `Invoice #${invoice?.invoiceNumber}`
                  : isArabic
                    ? "إصدار مطالبة مالية أو قسط اشتراك لطفل في الحضانة"
                    : "Issue a subscription or fee invoice for a child"}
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
          {!isEdit ? (
            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "الطفل *" : "Child *"}
              </label>
              <SelectDropdown
                value={childId}
                options={childrenQuery.data ?? []}
                onChange={setChildId}
                disabled={childrenQuery.loading}
                searchable
                searchPlaceholder={
                  isArabic ? "ابحث باسم الطفل أو ولي الأمر..." : "Search child or parent..."
                }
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
            </div>
          ) : (
            <div className="rounded-xl bg-page px-4 py-3 text-sm">
              <span className="text-muted">{isArabic ? "الطفل: " : "Child: "}</span>
              <span className="font-bold text-ink">{invoice?.child.name}</span>
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-sm font-bold text-ink">
              {isArabic ? "بيان الفاتورة *" : "Invoice Title *"}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                isArabic
                  ? "مثال: قسط شهر ديسمبر 2026"
                  : "e.g. December 2026 Monthly Tuition"
              }
              className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              {quickTitles.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setTitle(suggestion)}
                  className="rounded-lg border border-line bg-page px-2.5 py-1 text-xs font-medium text-muted transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary"
                >
                  + {suggestion}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "المبلغ (د.أ / JOD) *" : "Amount (JOD) *"}
              </label>
              <input
                type="number"
                required
                min="0.01"
                step="0.01"
                dir="ltr"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="150.00"
                className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "تاريخ الاستحقاق *" : "Due Date *"}
              </label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-bold text-ink">
                {isArabic ? "حالة الفاتورة" : "Status"}
              </label>
              <SelectDropdown
                value={status}
                options={statusOptions}
                onChange={(val) => setStatus(val as InvoiceStatus)}
              />
            </div>

            {status === "paid" ? (
              <div>
                <label className="mb-1.5 block text-sm font-bold text-ink">
                  {isArabic ? "طريقة الدفع" : "Payment Method"}
                </label>
                <SelectDropdown
                  value={paymentMethod}
                  options={paymentMethodOptions}
                  onChange={setPaymentMethod}
                />
              </div>
            ) : !isEdit ? (
              <div>
                <label className="mb-1.5 block text-sm font-bold text-ink">
                  {isArabic ? "رقم الفاتورة (تلقائي إذا تُرك فارغاً)" : "Invoice Number (Optional)"}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  placeholder="INV-2026-001"
                  className="h-11 w-full rounded-xl border border-line bg-page px-3.5 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
                />
              </div>
            ) : null}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-bold text-ink">
              {isArabic ? "ملاحظات (اختياري)" : "Notes (Optional)"}
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={
                isArabic
                  ? "أي تفاصيل إضافية حول القسط أو الخصم..."
                  : "Optional notes about installment or discount..."
              }
              className="w-full rounded-xl border border-line bg-page p-3 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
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
                    ? "إصدار الفاتورة"
                    : "Issue Invoice"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
