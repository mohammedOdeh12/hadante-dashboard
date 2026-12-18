"use client";

import { useState } from "react";
import {
  Baby,
  Eye,
  Mail,
  Pencil,
  Phone,
  Plus,
  Trash2,
  UserCheck,
  Users,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { useDebounce } from "@/hooks/useDebounce";
import { parentsService } from "@/services/parents.service";
import type { Parent } from "@/types";
import { LoadingBox } from "@/components/dashboard/LoadingBox";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchInput } from "@/components/ui/SearchInput";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { ParentFormModal } from "./ParentFormModal";
import { ParentDetailsModal } from "./ParentDetailsModal";

export function ParentsView() {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "active" | "inactive">("");
  const debouncedSearch = useDebounce(search);

  const [formModal, setFormModal] = useState<{
    open: boolean;
    parent: Parent | null;
  }>({ open: false, parent: null });

  const [parentToView, setParentToView] = useState<Parent | null>(null);
  const [parentToDelete, setParentToDelete] = useState<Parent | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const parentsQuery = useAsync(
    () =>
      parentsService.list({
        search: debouncedSearch,
        status: statusFilter || undefined,
      }),
    [debouncedSearch, statusFilter]
  );

  const allParents = parentsQuery.data ?? [];
  const activeCount = allParents.filter((p) => p.isActive !== false).length;
  const totalLinkedChildren = allParents.reduce(
    (sum, p) => sum + (p.childrenCount ?? 0),
    0
  );

  async function handleConfirmDelete() {
    if (!parentToDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await parentsService.remove(parentToDelete.id);
      setParentToDelete(null);
      parentsQuery.reload();
    } catch (err) {
      setParentToDelete(null);
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر حذف ولي الأمر"
            : "Failed to delete parent"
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
            {isArabic ? "أولياء الأمور" : "Parents Management"}
          </h1>
          <p className="mt-1 text-muted">
            {isArabic
              ? "إدارة حسابات أولياء الأمور وبيانات التواصل والأبناء المسجلين"
              : "Manage parent accounts, contact details, and linked children"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormModal({ open: true, parent: null })}
          className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-lg font-bold text-white shadow-md transition-colors hover:bg-primary/90 active:scale-95"
        >
          {isArabic ? "إضافة ولي أمر" : "Add Parent"}
                    <Plus className="size-5" />

        </button>
      </div>

      {/* بطاقات ملخص سريعة */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Users className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "إجمالي أولياء الأمور" : "Total Parents"}
            </p>
            <p className="text-2xl font-bold text-ink">{allParents.length}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 items-center justify-center rounded-xl bg-emerald-50 text-present">
            <UserCheck className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "الحسابات النشطة" : "Active Accounts"}
            </p>
            <p className="text-2xl font-bold text-ink">{activeCount}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 items-center justify-center rounded-xl bg-amber-50 text-stat-orange">
            <Baby className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "الأطفال المرتبطون" : "Linked Children"}
            </p>
            <p className="text-2xl font-bold text-ink">{totalLinkedChildren}</p>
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
                ? "ابحث بالاسم، رقم الهاتف، البريد، أو اسم الطفل..."
                : "Search by name, phone, email, or child..."
            }
            className="min-w-60 flex-1 lg:max-w-xl"
          />

          <div className="flex-1" />

          <SelectDropdown
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as "" | "active" | "inactive")}
            options={[
              { value: "", label: isArabic ? "جميع الحالات" : "All statuses" },
              { value: "active", label: isArabic ? "نشط" : "Active", dotClass: "bg-present" },
              {
                value: "inactive",
                label: isArabic ? "موقوف" : "Inactive",
                dotClass: "bg-gray-400",
              },
            ]}
            className="min-w-44"
            triggerClassName="h-12 bg-white font-semibold"
          />
        </div>
      </div>

      {/* جدول أولياء الأمور */}
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        {parentsQuery.error || !parentsQuery.data ? (
          <LoadingBox error={parentsQuery.error} onRetry={parentsQuery.reload} />
        ) : parentsQuery.data.length === 0 ? (
          <p className="py-16 text-center text-muted">
            {isArabic ? "لا يوجد أولياء أمور مطابقون" : "No parents found"}
          </p>
        ) : (
          <div
            className={`overflow-x-auto ${
              parentsQuery.loading ? "opacity-60 transition-opacity" : "transition-opacity"
            }`}
          >
            <table className="w-full min-w-210 text-start">
              <thead className="bg-page text-sm text-muted">
                <tr>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "ولي الأمر" : "Parent"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "معلومات التواصل" : "Contact"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "الأطفال" : "Children"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "حالة الحساب" : "Status"}
                  </th>
                  <th className="px-6 py-4 text-end font-semibold">
                    {isArabic ? "إجراءات" : "Actions"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {parentsQuery.data.map((parent) => (
                  <tr key={parent.id} className="transition-colors hover:bg-page/60">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft font-bold text-primary">
                          {(parent.firstName?.[0] ?? "P").toUpperCase()}
                        </span>
                        <div>
                          <p className="font-bold text-ink">{parent.name}</p>
                          <p className="text-xs text-muted" dir="ltr">
                            ID: #{parent.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-sm">
                      <p className="flex items-center gap-1.5 font-medium text-ink" dir="ltr">
                        <Phone className="size-3.5 text-muted" />
                        {parent.phone}
                      </p>
                      {parent.email && (
                        <p
                          className="mt-0.5 flex items-center gap-1.5 text-xs text-muted"
                          dir="ltr"
                        >
                          <Mail className="size-3.5" />
                          {parent.email}
                        </p>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      {!parent.children || parent.children.length === 0 ? (
                        <span className="text-sm text-muted">
                          {isArabic ? "لا يوجد أطفال" : "No children"}
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-1.5">
                          {parent.children.map((child) => (
                            <span
                              key={child.id}
                              className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary"
                            >
                              {child.firstName} {child.lastName}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                          parent.isActive
                            ? "bg-emerald-50 text-present"
                            : "bg-page text-muted"
                        }`}
                      >
                        <span
                          className={`size-1.5 rounded-full ${
                            parent.isActive ? "bg-present" : "bg-gray-400"
                          }`}
                        />
                        {parent.isActive
                          ? isArabic
                            ? "نشط"
                            : "Active"
                          : isArabic
                            ? "موقوف"
                            : "Inactive"}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-end">
                      <div className="inline-flex items-center gap-1 text-muted">
                        <button
                          type="button"
                          onClick={() => setParentToView(parent)}
                          title={isArabic ? "عرض التفاصيل" : "View Details"}
                          className="rounded-lg p-2 transition-colors hover:bg-page hover:text-ink"
                        >
                          <Eye className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormModal({ open: true, parent })}
                          title={isArabic ? "تعديل" : "Edit"}
                          className="rounded-lg p-2 transition-colors hover:bg-page hover:text-ink"
                        >
                          <Pencil className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setParentToDelete(parent)}
                          title={isArabic ? "حذف" : "Delete"}
                          className="rounded-lg p-2 transition-colors hover:bg-red-50 hover:text-absent"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* مودال الإضافة والتعديل */}
      <ParentFormModal
        key={formModal.open ? (formModal.parent?.id ?? "new") : "closed"}
        open={formModal.open}
        parent={formModal.parent}
        onClose={() => setFormModal({ open: false, parent: null })}
        onSaved={() => {
          setFormModal({ open: false, parent: null });
          parentsQuery.reload();
        }}
      />

      {/* مودال تفاصيل ولي الأمر والأطفال */}
      <ParentDetailsModal
        parent={parentToView}
        onClose={() => setParentToView(null)}
        onEdit={(p) => setFormModal({ open: true, parent: p })}
      />

      {/* مودال تأكيد الحذف */}
      <ConfirmDialog
        open={Boolean(parentToDelete)}
        variant="danger"
        icon={<Trash2 className="size-6" strokeWidth={2} />}
        title={isArabic ? "حذف حساب ولي الأمر" : "Delete Parent"}
        description={
          parentToDelete
            ? isArabic
              ? `هل أنت متأكد من حذف ولي الأمر "${parentToDelete.name}"؟ يرجى التأكد من عدم ارتباطه بأطفال نشطين.`
              : `Are you sure you want to delete "${parentToDelete.name}"? Make sure no active children depend on this account.`
            : ""
        }
        confirmLabel={isArabic ? "حذف" : "Delete"}
        cancelLabel={isArabic ? "إلغاء" : "Cancel"}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setParentToDelete(null)}
      />
    </div>
  );
}
