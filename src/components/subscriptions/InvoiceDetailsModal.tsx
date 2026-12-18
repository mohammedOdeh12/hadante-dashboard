"use client";

import { useEffect } from "react";
import { Calendar, CreditCard, FileText, Receipt, User, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { invoicesService } from "@/services/invoices.service";
import type { ChildInvoice, PaymentMethod } from "@/types";

interface InvoiceDetailsModalProps {
  invoice: ChildInvoice | null;
  onClose: () => void;
  onEdit: (invoice: ChildInvoice) => void;
}

function formatPaymentMethod(method: PaymentMethod | null, isArabic: boolean): string {
  switch (method) {
    case "cash":
      return isArabic ? "نقداً (Cash)" : "Cash";
    case "cliq":
      return isArabic ? "كليك (CliQ)" : "CliQ";
    case "card":
      return isArabic ? "بطاقة بنكية (Card)" : "Card";
    case "bank_transfer":
      return isArabic ? "تحويل بنكي" : "Bank Transfer";
    case "other":
      return isArabic ? "أخرى" : "Other";
    default:
      return "—";
  }
}

export function InvoiceDetailsModal({
  invoice,
  onClose,
  onEdit,
}: InvoiceDetailsModalProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";

  const detailsQuery = useAsync(async () => {
    if (!invoice) return null;
    return await invoicesService.getById(invoice.id);
  }, [invoice?.id]);

  useEffect(() => {
    if (!invoice) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [invoice, onClose]);

  if (!invoice) return null;

  const data = detailsQuery.data ?? invoice;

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

      <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Receipt className="size-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-ink">{data.title}</h2>
              <p className="text-xs text-muted" dir="ltr">
                {data.invoiceNumber}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-muted hover:bg-page hover:text-ink"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-4 rounded-2xl bg-page p-5 text-center">
          <p className="text-xs text-muted">
            {isArabic ? "قيمة الفاتورة" : "Invoice Amount"}
          </p>
          <p className="mt-1 text-3xl font-extrabold text-primary" dir="ltr">
            {data.amount.toFixed(2)} JOD
          </p>
        </div>

        <div className="mt-4 space-y-3 rounded-xl border border-line p-4 text-sm">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-muted">
              <User className="size-4 text-primary" />
              {isArabic ? "الطفل:" : "Child:"}
            </span>
            <span className="font-bold text-ink">{data.child.name}</span>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-muted">
              <Calendar className="size-4 text-primary" />
              {isArabic ? "تاريخ الاستحقاق:" : "Due Date:"}
            </span>
            <span className="font-semibold text-ink" dir="ltr">
              {data.dueDate}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-muted">
              <CreditCard className="size-4 text-primary" />
              {isArabic ? "طريقة الدفع:" : "Payment Method:"}
            </span>
            <span className="font-semibold text-ink">
              {formatPaymentMethod(data.paymentMethod, isArabic)}
            </span>
          </div>

          {data.paidAt && (
            <div className="flex items-center justify-between">
              <span className="text-muted">
                {isArabic ? "تاريخ السداد الفعلي:" : "Paid At:"}
              </span>
              <span className="font-semibold text-present" dir="ltr">
                {data.paidAt.slice(0, 10)}
              </span>
            </div>
          )}

          {data.notes && (
            <div className="border-t border-line pt-3">
              <p className="mb-1 flex items-center gap-1.5 text-xs font-bold text-muted">
                <FileText className="size-3.5" />
                {isArabic ? "ملاحظات:" : "Notes:"}
              </p>
              <p className="text-ink">{data.notes}</p>
            </div>
          )}
        </div>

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
            {isArabic ? "تعديل الفاتورة" : "Edit Invoice"}
          </button>
        </div>
      </div>
    </div>
  );
}
