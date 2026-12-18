"use client";

import { useMemo, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { useDebounce } from "@/hooks/useDebounce";
import { announcementsService } from "@/services/announcements.service";
import type {
  Announcement,
  AnnouncementClassroomSummary,
  AnnouncementType,
} from "@/types";
import { LoadingBox } from "@/components/dashboard/LoadingBox";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { announcementsCopy } from "./announcements.copy";
import { AnnouncementCard } from "./AnnouncementCard";
import { AnnouncementDetailsModal } from "./AnnouncementDetailsModal";
import {
  AnnouncementFilters,
  GLOBAL_SCOPE_VALUE,
} from "./AnnouncementFilters";
import { AnnouncementFormModal } from "./AnnouncementFormModal";
import { AnnouncementStats } from "./AnnouncementStats";

export function AnnouncementsView() {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const copy = announcementsCopy[isArabic ? "ar" : "en"];

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [audienceFilter, setAudienceFilter] = useState("");
  const [pinnedOnly, setPinnedOnly] = useState(false);
  const debouncedSearch = useDebounce(search);

  const [formModal, setFormModal] = useState<{
    open: boolean;
    announcement: Announcement | null;
  }>({ open: false, announcement: null });

  const [announcementToView, setAnnouncementToView] =
    useState<Announcement | null>(null);
  const [announcementToDelete, setAnnouncementToDelete] =
    useState<Announcement | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingPinId, setTogglingPinId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const classroomsQuery = useAsync(
    () => announcementsService.listClassrooms(),
    []
  );

  const announcementsQuery = useAsync(
    () =>
      announcementsService.list({
        search: debouncedSearch,
        type: (typeFilter || undefined) as AnnouncementType | undefined,
        globalOnly: audienceFilter === GLOBAL_SCOPE_VALUE,
        classroomId:
          audienceFilter && audienceFilter !== GLOBAL_SCOPE_VALUE
            ? audienceFilter
            : undefined,
        pinnedOnly,
      }),
    [debouncedSearch, typeFilter, audienceFilter, pinnedOnly]
  );

  const announcements = useMemo(
    () => announcementsQuery.data ?? [],
    [announcementsQuery.data]
  );

  const classrooms = useMemo(() => {
    const map = new Map<string, AnnouncementClassroomSummary>();
    for (const c of classroomsQuery.data ?? []) {
      map.set(c.id, c);
    }
    for (const a of announcements) {
      if (a.classroom && !map.has(a.classroom.id)) {
        map.set(a.classroom.id, a.classroom);
      }
    }
    return Array.from(map.values());
  }, [classroomsQuery.data, announcements]);

  async function handleTogglePin(item: Announcement) {
    setTogglingPinId(item.id);
    setActionError(null);
    try {
      const updated = await announcementsService.update(item.id, {
        isPinned: !item.isPinned,
      });
      if (announcementToView?.id === updated.id) {
        setAnnouncementToView(updated);
      }
      announcementsQuery.reload();
    } catch (err) {
      setActionError(
        err instanceof Error && err.message ? err.message : copy.errors.togglePin
      );
    } finally {
      setTogglingPinId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!announcementToDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await announcementsService.remove(announcementToDelete.id);
      if (announcementToView?.id === announcementToDelete.id) {
        setAnnouncementToView(null);
      }
      setAnnouncementToDelete(null);
      announcementsQuery.reload();
    } catch (err) {
      setAnnouncementToDelete(null);
      setActionError(
        err instanceof Error && err.message ? err.message : copy.errors.delete
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* العنوان والزر الرئيسي */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{copy.title}</h1>
          <p className="mt-1 text-muted">{copy.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setFormModal({ open: true, announcement: null })}
          className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-lg font-bold text-white shadow-md transition-colors hover:bg-primary/90 active:scale-95"
        >
          {copy.addButton}
                    <Plus className="size-5" />

        </button>
      </div>

      {/* بطاقات الملخص */}
      <AnnouncementStats announcements={announcements} copy={copy.stats} />

      {actionError && (
        <div className="flex items-center justify-between rounded-xl border border-absent/30 bg-red-50 px-4 py-3 text-sm font-medium text-absent">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="font-bold underline"
          >
            {copy.actions.dismiss}
          </button>
        </div>
      )}

      {/* شريط البحث والفلترة */}
      <AnnouncementFilters
        search={search}
        onSearchChange={setSearch}
        typeFilter={typeFilter}
        onTypeFilterChange={setTypeFilter}
        audienceFilter={audienceFilter}
        onAudienceFilterChange={setAudienceFilter}
        pinnedOnly={pinnedOnly}
        onTogglePinnedOnly={() => setPinnedOnly((prev) => !prev)}
        classrooms={classrooms}
        isArabic={isArabic}
        copy={copy.filters}
      />

      {/* شبكة بطاقات الإعلانات */}
      {announcementsQuery.error || !announcementsQuery.data ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
          <LoadingBox
            error={announcementsQuery.error}
            onRetry={announcementsQuery.reload}
          />
        </div>
      ) : announcements.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white py-16 text-center shadow-sm">
          <p className="text-muted">{copy.empty}</p>
        </div>
      ) : (
        <div
          className={`grid gap-4 lg:grid-cols-2 ${
            announcementsQuery.loading
              ? "opacity-60 transition-opacity"
              : "transition-opacity"
          }`}
        >
          {announcements.map((item) => (
            <AnnouncementCard
              key={item.id}
              item={item}
              isArabic={isArabic}
              copy={copy}
              togglingPin={togglingPinId === item.id}
              onTogglePin={handleTogglePin}
              onView={setAnnouncementToView}
              onEdit={(target) =>
                setFormModal({ open: true, announcement: target })
              }
              onDelete={setAnnouncementToDelete}
            />
          ))}
        </div>
      )}

      <AnnouncementFormModal
        open={formModal.open}
        announcement={formModal.announcement}
        classrooms={classrooms}
        onClose={() => setFormModal({ open: false, announcement: null })}
        onSaved={() => {
          setFormModal({ open: false, announcement: null });
          announcementsQuery.reload();
        }}
      />

      <AnnouncementDetailsModal
        announcement={announcementToView}
        isArabic={isArabic}
        copy={copy}
        togglingPin={
          announcementToView ? togglingPinId === announcementToView.id : false
        }
        onTogglePin={handleTogglePin}
        onEdit={(target) => {
          setAnnouncementToView(null);
          setFormModal({ open: true, announcement: target });
        }}
        onClose={() => setAnnouncementToView(null)}
      />

      <ConfirmDialog
        open={Boolean(announcementToDelete)}
        variant="danger"
        icon={<Trash2 className="size-6" strokeWidth={2} />}
        title={copy.deleteDialog.title}
        description={
          announcementToDelete
            ? copy.deleteDialog.description(announcementToDelete.title)
            : ""
        }
        confirmLabel={copy.actions.delete}
        cancelLabel={copy.actions.cancel}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setAnnouncementToDelete(null)}
      />
    </div>
  );
}
