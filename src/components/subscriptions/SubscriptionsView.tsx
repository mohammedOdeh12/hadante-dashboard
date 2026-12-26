"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  Eye,
  Pencil,
  Plus,
  Printer,
  Receipt,
  Trash2,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { useDebounce } from "@/hooks/useDebounce";
import { childrenService } from "@/services/children.service";
import { invoicesService } from "@/services/invoices.service";
import type { ChildInvoice, InvoiceStatus, PaymentMethod } from "@/types";
import { LoadingBox } from "@/components/dashboard/LoadingBox";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchInput } from "@/components/ui/SearchInput";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { InvoiceFormModal } from "./InvoiceFormModal";
import { QuickPayModal } from "./QuickPayModal";
import { InvoiceDetailsModal } from "./InvoiceDetailsModal";
import { printInvoice } from "./printInvoice";

function getStatusBadge(status: InvoiceStatus, isArabic: boolean) {
  switch (status) {
    case "paid":
      return {
        label: isArabic ? "مدفوعة" : "Paid",
        classes: "bg-emerald-50 text-present",
        dot: "bg-present",
      };
    case "overdue":
      return {
        label: isArabic ? "متأخرة السداد" : "Overdue",
        classes: "bg-red-50 text-absent",
        dot: "bg-absent",
      };
    case "cancelled":
      return {
        label: isArabic ? "ملغاة" : "Cancelled",
        classes: "bg-page text-muted",
        dot: "bg-gray-400",
      };
    default:
      return {
        label: isArabic ? "قيد الانتظار" : "Pending",
        classes: "bg-amber-50 text-stat-orange",
        dot: "bg-stat-orange",
      };
  }
}

function getMethodLabel(method: PaymentMethod | null, isArabic: boolean): string {
  switch (method) {
    case "cash":
      return isArabic ? "نقداً" : "Cash";
    case "cliq":
      return "CliQ";
    case "card":
      return isArabic ? "بطاقة" : "Card";
    case "bank_transfer":
      return isArabic ? "تحويل بنكي" : "Transfer";
    case "other":
      return isArabic ? "أخرى" : "Other";
    default:
      return "—";
  }
}

export function SubscriptionsView() {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | "">("");
  const [childFilter, setChildFilter] = useState("");
  const debouncedSearch = useDebounce(search);

  const [formModal, setFormModal] = useState<{
    open: boolean;
    invoice: ChildInvoice | null;
  }>({ open: false, invoice: null });

  const [invoiceToPay, setInvoiceToPay] = useState<ChildInvoice | null>(null);
  const [invoiceToView, setInvoiceToView] = useState<ChildInvoice | null>(null);
  const [invoiceToDelete, setInvoiceToDelete] = useState<ChildInvoice | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const childrenQuery = useAsync(() => childrenService.list());

  const invoicesQuery = useAsync(
    () =>
      invoicesService.list({
        search: debouncedSearch,
        status: statusFilter || undefined,
        childId: childFilter || undefined,
      }),
    [debouncedSearch, statusFilter, childFilter]
  );

  const invoices = invoicesQuery.data ?? [];

  const collectedTotal = invoices
    .filter((i) => i.status === "paid")
    .reduce((sum, i) => sum + i.amount, 0);
  const pendingInvoices = invoices.filter((i) => i.status === "pending");
  const overdueInvoices = invoices.filter((i) => i.status === "overdue");
  const activeCount = invoices.filter((i) => i.status !== "cancelled").length;

  async function handleConfirmDelete() {
    if (!invoiceToDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await invoicesService.remove(invoiceToDelete.id);
      setInvoiceToDelete(null);
      invoicesQuery.reload();
    } catch (err) {
      setInvoiceToDelete(null);
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر حذف الفاتورة"
            : "Failed to delete invoice"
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
            {isArabic ? "الاشتراكات والفواتير" : "Subscriptions & Invoices"}
          </h1>
          <p className="mt-1 text-muted">
            {isArabic
              ? "إصدار فواتير الأقساط ومتابعة المدفوعات والمستحقات المالية للأطفال"
              : "Issue tuition invoices and track payments and pending balances"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormModal({ open: true, invoice: null })}
          className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-lg font-bold text-white shadow-md transition-colors hover:bg-primary/90 active:scale-95"
        >
          {isArabic ? "إصدار فاتورة" : "New Invoice"}
          <Plus className="size-5" />
        </button>
      </div>

      {/* بطاقات الملخص المالي */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-present">
            <Banknote className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "المبالغ المحصّلة" : "Collected Amount"}
            </p>
            <p className="text-xl font-bold text-ink" dir="ltr">
              {collectedTotal.toFixed(2)} JOD
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-stat-orange">
            <Clock className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "قيد الانتظار" : "Pending Invoices"}
            </p>
            <p className="text-xl font-bold text-ink">{pendingInvoices.length}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-red-50 text-absent">
            <AlertTriangle className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "متأخرة السداد" : "Overdue Invoices"}
            </p>
            <p className="text-xl font-bold text-ink">{overdueInvoices.length}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Receipt className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "الفواتير النشطة" : "Active Invoices"}
            </p>
            <p className="text-xl font-bold text-ink">{activeCount}</p>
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
                ? "ابحث برقم الفاتورة، البيان، أو اسم الطفل..."
                : "Search by invoice #, title, or child name..."
            }
            className="min-w-60 flex-1 lg:max-w-xl"
          />

          <div className="flex-1" />

          <SelectDropdown
            value={childFilter}
            onChange={setChildFilter}
            searchable
            searchPlaceholder={isArabic ? "ابحث عن طفل..." : "Search child..."}
            options={[
              { value: "", label: isArabic ? "جميع الأطفال" : "All children" },
              ...(childrenQuery.data ?? []).map((c) => ({
                value: String(c.id),
                label: `${c.firstName} ${c.lastName}`.trim(),
              })),
            ]}
            className="min-w-48"
            triggerClassName="h-12 bg-white font-semibold"
          />

          <SelectDropdown
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as InvoiceStatus | "")}
            options={[
              { value: "", label: isArabic ? "جميع الحالات" : "All statuses" },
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
            ]}
            className="min-w-44"
            triggerClassName="h-12 bg-white font-semibold"
          />
        </div>
      </div>

      {/* جدول الفواتير */}
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        {invoicesQuery.error || !invoicesQuery.data ? (
          <LoadingBox error={invoicesQuery.error} onRetry={invoicesQuery.reload} />
        ) : invoicesQuery.data.length === 0 ? (
          <p className="py-16 text-center text-muted">
            {isArabic ? "لا توجد فواتير مطابقة" : "No invoices found"}
          </p>
        ) : (
          <div
            className={`overflow-x-auto ${
              invoicesQuery.loading ? "opacity-60 transition-opacity" : "transition-opacity"
            }`}
          >
            <table className="w-full min-w-230 text-start">
              <thead className="bg-page text-sm text-muted">
                <tr>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "رقم الفاتورة" : "Invoice #"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "الطفل" : "Child"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "البيان" : "Title"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "المبلغ" : "Amount"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "الاستحقاق" : "Due Date"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "الحالة" : "Status"}
                  </th>
                  <th className="px-6 py-4 text-end font-semibold">
                    {isArabic ? "إجراءات" : "Actions"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {invoicesQuery.data.map((inv) => {
                  const badge = getStatusBadge(inv.status, isArabic);
                  const canQuickPay = inv.status === "pending" || inv.status === "overdue";

                  return (
                    <tr key={inv.id} className="transition-colors hover:bg-page/60">
                      <td className="px-6 py-4">
                        <span className="font-mono text-xs font-bold text-ink" dir="ltr">
                          {inv.invoiceNumber}
                        </span>
                      </td>

                      <td className="px-6 py-4 font-bold text-ink">{inv.child.name}</td>

                      <td className="px-6 py-4">
                        <p className="font-semibold text-ink">{inv.title}</p>
                        {inv.paymentMethod && (
                          <p className="text-xs text-muted">
                            {isArabic ? "الدفع: " : "Via: "}
                            {getMethodLabel(inv.paymentMethod, isArabic)}
                          </p>
                        )}
                      </td>

                      <td className="px-6 py-4 font-bold text-ink" dir="ltr">
                        {inv.amount.toFixed(2)} JOD
                      </td>

                      <td className="px-6 py-4 text-sm text-muted" dir="ltr">
                        {inv.dueDate}
                      </td>

                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${badge.classes}`}
                        >
                          <span className={`size-1.5 rounded-full ${badge.dot}`} />
                          {badge.label}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-end">
                        <div className="inline-flex items-center gap-1 text-muted">
                          {canQuickPay && (
                            <button
                              type="button"
                              onClick={() => setInvoiceToPay(inv)}
                              title={isArabic ? "تأكيد السداد" : "Mark as Paid"}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-present transition-colors hover:bg-emerald-100"
                            >
                              <CheckCircle2 className="size-3.5" />
                              {isArabic ? "سداد" : "Pay"}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setInvoiceToView(inv)}
                            title={isArabic ? "عرض التفاصيل" : "View Details"}
                            className="rounded-lg p-2 transition-colors hover:bg-page hover:text-ink"
                          >
                            <Eye className="size-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => printInvoice(inv, isArabic)}
                            title={isArabic ? "طباعة الفاتورة" : "Print Invoice"}
                            aria-label={isArabic ? "طباعة الفاتورة" : "Print Invoice"}
                            className="rounded-lg p-2 transition-colors hover:bg-primary-soft hover:text-primary"
                          >
                            <Printer className="size-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setFormModal({ open: true, invoice: inv })}
                            title={isArabic ? "تعديل" : "Edit"}
                            className="rounded-lg p-2 transition-colors hover:bg-page hover:text-ink"
                          >
                            <Pencil className="size-4" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setInvoiceToDelete(inv)}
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

      {/* مودال إصدار وتعديل الفاتورة */}
      <InvoiceFormModal
        key={formModal.open ? (formModal.invoice?.id ?? "new") : "closed"}
        open={formModal.open}
        invoice={formModal.invoice}
        onClose={() => setFormModal({ open: false, invoice: null })}
        onSaved={() => {
          setFormModal({ open: false, invoice: null });
          invoicesQuery.reload();
        }}
      />

      {/* مودال تأكيد السداد السريع */}
      <QuickPayModal
        invoice={invoiceToPay}
        onClose={() => setInvoiceToPay(null)}
        onPaid={() => {
          setInvoiceToPay(null);
          invoicesQuery.reload();
        }}
      />

      {/* مودال تفاصيل الفاتورة */}
      <InvoiceDetailsModal
        invoice={invoiceToView}
        onClose={() => setInvoiceToView(null)}
        onEdit={(inv) => setFormModal({ open: true, invoice: inv })}
      />

      {/* مودال تأكيد الحذف */}
      <ConfirmDialog
        open={Boolean(invoiceToDelete)}
        variant="danger"
        icon={<Trash2 className="size-6" strokeWidth={2} />}
        title={isArabic ? "حذف الفاتورة" : "Delete Invoice"}
        description={
          invoiceToDelete
            ? isArabic
              ? `هل أنت متأكد من حذف الفاتورة "${invoiceToDelete.title}" (${invoiceToDelete.invoiceNumber})؟`
              : `Are you sure you want to delete "${invoiceToDelete.title}" (${invoiceToDelete.invoiceNumber})?`
            : ""
        }
        confirmLabel={isArabic ? "حذف" : "Delete"}
        cancelLabel={isArabic ? "إلغاء" : "Cancel"}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setInvoiceToDelete(null)}
      />
    </div>
  );
}
