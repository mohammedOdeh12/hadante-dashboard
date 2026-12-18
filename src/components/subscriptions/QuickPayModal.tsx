"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { invoicesService } from "@/services/invoices.service";
import { SelectDropdown, type SelectOption } from "@/components/ui/SelectDropdown";
import type { ChildInvoice, PaymentMethod } from "@/types";

interface QuickPayModalProps {
  invoice: ChildInvoice | null;
  onClose: () => void;
  onPaid: () => void;
}

export function QuickPayModal({ invoice, onClose, onPaid }: QuickPayModalProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("cash");
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const methodOptions = useMemo<SelectOption[]>(
    () => [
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

  useEffect(() => {
    if (!invoice) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !submitting) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [invoice, submitting, onClose]);

  if (!invoice) return null;

  async function handleConfirm(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!invoice) return;
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await invoicesService.update(invoice.id, {
        status: "paid",
        paymentMethod,
      });
      onPaid();
    } catch (err) {
      setErrorMessage(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر تأكيد سداد الفاتورة"
            : "Failed to confirm payment"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-100 flex items-center justify-center p-4"
    >
      <div
        onClick={() => !submitting && onClose()}
        aria-hidden="true"
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-line bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <span className="flex size-11 items-center justify-center rounded-xl bg-emerald-50 text-present">
              <CheckCircle2 className="size-6" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-ink">
                {isArabic ? "تأكيد سداد الفاتورة" : "Confirm Invoice Payment"}
              </h2>
              <p className="text-xs text-muted" dir="ltr">
                {invoice.invoiceNumber}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1.5 text-muted hover:bg-page hover:text-ink"
          >
            <X className="size-5" />
          </button>
        </div>

        {errorMessage && (
          <div className="mt-4 flex items-start gap-2 rounded-xl border border-absent/30 bg-red-50 p-3 text-sm text-absent">
            <AlertCircle className="mt-0.5 size-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleConfirm} className="mt-4 space-y-4">
          <div className="space-y-1.5 rounded-xl bg-page p-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">{isArabic ? "الطفل:" : "Child:"}</span>
              <span className="font-bold text-ink">{invoice.child.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">{isArabic ? "البيان:" : "Title:"}</span>
              <span className="font-semibold text-ink">{invoice.title}</span>
            </div>
            <div className="flex justify-between border-t border-line pt-2">
              <span className="text-muted">{isArabic ? "المبلغ المستحق:" : "Amount:"}</span>
              <span className="text-base font-bold text-present" dir="ltr">
                {invoice.amount.toFixed(2)} JOD
              </span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-bold text-ink">
              {isArabic ? "طريقة الدفع *" : "Payment Method *"}
            </label>
            <SelectDropdown
              value={paymentMethod}
              options={methodOptions}
              onChange={(val) => setPaymentMethod(val as PaymentMethod)}
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="h-10 rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page"
            >
              {isArabic ? "إلغاء" : "Cancel"}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="h-10 rounded-xl bg-present px-5 text-sm font-bold text-white shadow-sm hover:opacity-95 disabled:opacity-60"
            >
              {submitting
                ? isArabic
                  ? "جارٍ التأكيد..."
                  : "Confirming..."
                : isArabic
                  ? "تأكيد الدفع"
                  : "Confirm Payment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
