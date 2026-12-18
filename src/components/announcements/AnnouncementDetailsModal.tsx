"use client";

import { Clock, Pin, PinOff, X } from "lucide-react";
import type { Announcement } from "@/types";
import {
  formatAnnouncementDate,
  getAnnouncementTypeMeta,
} from "./announcementHelpers";
import type { AnnouncementsCopy } from "./announcements.copy";

interface AnnouncementDetailsModalProps {
  announcement: Announcement | null;
  isArabic: boolean;
  copy: AnnouncementsCopy;
  togglingPin: boolean;
  onTogglePin: (item: Announcement) => void;
  onEdit: (item: Announcement) => void;
  onClose: () => void;
}

export function AnnouncementDetailsModal({
  announcement,
  isArabic,
  copy,
  togglingPin,
  onTogglePin,
  onEdit,
  onClose,
}: AnnouncementDetailsModalProps) {
  if (!announcement) return null;

  const typeMeta = getAnnouncementTypeMeta(announcement.type);
  const TypeIcon = typeMeta.icon;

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

      <div className="relative z-10 max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-3">
            <span
              className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${typeMeta.iconClasses}`}
            >
              <TypeIcon className="size-5" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-ink">
                {announcement.title}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                <span
                  className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-bold ${typeMeta.badgeClasses}`}
                >
                  {isArabic ? typeMeta.labelAr : typeMeta.labelEn}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-page px-2 py-0.5 text-[11px] font-semibold text-ink">
                  {announcement.classroom
                    ? announcement.classroom.name
                    : copy.allClasses}
                </span>
                {announcement.isPinned && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-stat-orange">
                    <Pin className="size-3" />
                    {copy.pinnedBadge}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={copy.actions.close}
            className="rounded-lg p-1.5 text-muted hover:bg-page hover:text-ink"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm">
          <div className="rounded-xl bg-page p-4">
            <p className="whitespace-pre-line leading-relaxed text-ink">
              {announcement.content}
            </p>
          </div>

          <p className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Clock className="size-3.5" />
            {copy.details.publishedPrefix}
            {formatAnnouncementDate(announcement.createdAt, isArabic)}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2.5 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-10 rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page"
          >
            {copy.actions.close}
          </button>
          <button
            type="button"
            disabled={togglingPin}
            onClick={() => onTogglePin(announcement)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-4 text-sm font-bold text-stat-orange hover:bg-amber-100 disabled:opacity-60"
          >
            {announcement.isPinned ? (
              <>
                <PinOff className="size-4" />
                {copy.actions.unpin}
              </>
            ) : (
              <>
                <Pin className="size-4" />
                {copy.actions.pin}
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => onEdit(announcement)}
            className="h-10 rounded-xl bg-primary px-5 text-sm font-bold text-white hover:bg-primary/90"
          >
            {copy.actions.edit}
          </button>
        </div>
      </div>
    </div>
  );
}
