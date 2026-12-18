"use client";

import { useEffect, type ReactNode } from "react";
import { AlertTriangle, HelpCircle, X } from "lucide-react";

export type ConfirmVariant = "danger" | "primary";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmVariant;
  icon?: ReactNode;
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "تأكيد",
  cancelLabel = "إلغاء",
  variant = "danger",
  icon,
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !loading) {
        onCancel();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, loading, onCancel]);

  if (!open) return null;

  const isDanger = variant === "danger";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      className="fixed inset-0 z-100 flex items-center justify-center p-4"
    >
      {/* الخلفية المعتمة */}
      <div
        onClick={() => !loading && onCancel()}
        aria-hidden="true"
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity duration-200"
      />

      {/* صندوق التنبيه */}
      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-line bg-white p-6 shadow-xl transition-all duration-200">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          aria-label="Close"
          className="absolute inset-e-4 top-4 rounded-lg p-1.5 text-muted transition-colors hover:bg-page hover:text-ink disabled:opacity-50"
        >
          <X className="size-5" />
        </button>

        <div className="flex flex-col items-center text-center sm:flex-row sm:items-start sm:text-start sm:gap-4">
          {/* الأيقونة */}
          <div
            className={`mb-4 flex size-12 shrink-0 items-center justify-center rounded-2xl sm:mb-0 ${
              isDanger
                ? "bg-red-50 text-absent"
                : "bg-primary-soft text-primary"
            }`}
          >
            {icon ??
              (isDanger ? (
                <AlertTriangle className="size-6" strokeWidth={2} />
              ) : (
                <HelpCircle className="size-6" strokeWidth={2} />
              ))}
          </div>

          {/* النصوص */}
          <div className="min-w-0 flex-1">
            <h3
              id="confirm-dialog-title"
              className="text-lg font-bold text-ink"
            >
              {title}
            </h3>
            {description && (
              <p className="mt-1.5 text-sm leading-relaxed text-muted">
                {description}
              </p>
            )}
          </div>
        </div>

        {/* أزرار الإجراء */}
        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="h-11 rounded-xl border border-line bg-white px-5 text-sm font-semibold text-ink transition-colors hover:bg-page disabled:opacity-50"
          >
            {cancelLabel}
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`h-11 rounded-xl px-5 text-sm font-bold text-white shadow-sm transition-all active:scale-95 disabled:opacity-60 ${
              isDanger
                ? "bg-absent hover:bg-red-700"
                : "bg-primary hover:bg-primary-dark"
            }`}
          >
            {loading ? "..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}