"use client";

import { useState } from "react";
import { Filter, Plus, Trash2 } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { useDebounce } from "@/hooks/useDebounce";
import { api } from "@/lib/api/client";
import { childrenService } from "@/services/children.service";
import type { Child, ChildStatus } from "@/types";
import { LoadingBox } from "@/components/dashboard/LoadingBox";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchInput } from "@/components/ui/SearchInput";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { ChildFormModal, type ClassroomOption } from "./ChildFormModal";
import { ChildrenTable } from "./ChildrenTable";

const STATUSES: ChildStatus[] = ["active", "inactive", "expired"];

function parseAge(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

export function ChildrenView() {
  const { t, lang } = useLanguage();
  const isArabic = lang === "ar";

  const [search, setSearch] = useState("");
  const [groupId, setGroupId] = useState("");
  const [status, setStatus] = useState<ChildStatus | "">("");
  const [showFilters, setShowFilters] = useState(false);

  const [formModal, setFormModal] = useState<{ open: boolean; child: Child | null }>({
    open: false,
    child: null,
  });
  const [childToDelete, setChildToDelete] = useState<Child | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const debouncedSearch = useDebounce(search);

  const groups = useAsync(async (): Promise<ClassroomOption[]> => {
    const res = await api.get<unknown>("/nursery/classrooms");
    const list = Array.isArray(res)
      ? res
      : res && typeof res === "object"
        ? ((res as Record<string, unknown>).data ??
            (res as Record<string, unknown>).classrooms ??
            [])
        : [];

    if (!Array.isArray(list)) return [];

    return list.map((item: Record<string, unknown>) => ({
      id: String(item.id ?? ""),
      name: String(item.name ?? ""),
      minAge: parseAge(item.minAge),
      maxAge: parseAge(item.maxAge),
    }));
  });

  const children = useAsync(
    () =>
      childrenService.list({
        search: debouncedSearch,
        groupId: groupId || undefined,
        status: status || undefined,
      }),
    [debouncedSearch, groupId, status],
  );

  async function handleConfirmDelete() {
    if (!childToDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await childrenService.remove(childToDelete.id);
      setChildToDelete(null);
      children.reload();
    } catch (err) {
      setChildToDelete(null);
      setActionError(err instanceof Error && err.message ? err.message : t.children.deleteError);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{t.children.title}</h1>
          <p className="mt-1 text-muted">{t.children.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setFormModal({ open: true, child: null })}
          className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-lg font-bold text-white shadow-md transition-colors hover:bg-primary/90 active:scale-95"
        >
          {t.children.addChild}
                    <Plus className="size-5" />

        </button>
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

      <div className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={t.children.searchPlaceholder}
            className="min-w-60 flex-1 lg:max-w-xl"
          />
          <div className="flex-1" />
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`flex h-12 items-center gap-2 rounded-xl border px-5 font-semibold transition-colors ${
              showFilters || status ? "border-primary bg-primary-soft text-primary" : "border-line hover:bg-page"
            }`}
          >
            <Filter className="size-5" />
            {t.children.filter}
          </button>
          <SelectDropdown
            value={groupId}
            onChange={setGroupId}
            options={[
              { value: "", label: t.children.allGroups },
              ...(groups.data ?? []).map((g) => ({ value: g.id, label: g.name })),
            ]}
            className="min-w-48"
            triggerClassName="h-12 bg-white font-semibold"
          />
        </div>

        {showFilters && (
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            {(["", ...STATUSES] as const).map((s) => (
              <button
                key={s || "all"}
                type="button"
                onClick={() => setStatus(s)}
                className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition-colors ${
                  status === s ? "border-primary bg-primary text-white" : "border-line hover:bg-page"
                }`}
              >
                {s ? t.children.status[s] : t.children.allStatuses}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        {children.error || !children.data ? (
          <LoadingBox error={children.error} onRetry={children.reload} />
        ) : children.data.length === 0 ? (
          <p className="py-16 text-center text-muted">{t.children.empty}</p>
        ) : (
          <div className={children.loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
            <ChildrenTable
              items={children.data}
              onEdit={(child) => setFormModal({ open: true, child })}
              onDelete={(child) => setChildToDelete(child)}
            />
          </div>
        )}
      </div>

      {/* مودال الإضافة والتعديل */}
      <ChildFormModal
        key={formModal.open ? (formModal.child?.id ?? "new") : "closed"}
        open={formModal.open}
        child={formModal.child}
        groups={groups.data ?? []}
        onClose={() => setFormModal({ open: false, child: null })}
        onSaved={() => {
          setFormModal({ open: false, child: null });
          children.reload();
        }}
      />

      {/* مودال تأكيد الحذف */}
      <ConfirmDialog
        open={Boolean(childToDelete)}
        variant="danger"
        icon={<Trash2 className="size-6" strokeWidth={2} />}
        title={isArabic ? "حذف بيانات الطفل" : "Delete Child"}
        description={
          childToDelete
            ? isArabic
              ? `هل أنت متأكد من حذف الطفل "${childToDelete.firstName} ${childToDelete.lastName}"؟ لا يمكن التراجع عن هذا الإجراء.`
              : `Are you sure you want to delete "${childToDelete.firstName} ${childToDelete.lastName}"? This action cannot be undone.`
            : ""
        }
        confirmLabel={t.children.actions.delete}
        cancelLabel={isArabic ? "إلغاء" : "Cancel"}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setChildToDelete(null)}
      />
    </div>
  );
}