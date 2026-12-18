"use client";

import {
  Clock,
  Eye,
  Globe,
  Pencil,
  Pin,
  PinOff,
  Shapes,
  Trash2,
} from "lucide-react";
import type { Announcement } from "@/types";
import {
  formatAnnouncementDate,
  getAnnouncementTypeMeta,
} from "./announcementHelpers";
import type { AnnouncementsCopy } from "./announcements.copy";

interface AnnouncementCardProps {
  item: Announcement;
  isArabic: boolean;
  copy: AnnouncementsCopy;
  togglingPin: boolean;
  onTogglePin: (item: Announcement) => void;
  onView: (item: Announcement) => void;
  onEdit: (item: Announcement) => void;
  onDelete: (item: Announcement) => void;
}

export function AnnouncementCard({
  item,
  isArabic,
  copy,
  togglingPin,
  onTogglePin,
  onView,
  onEdit,
  onDelete,
}: AnnouncementCardProps) {
  const typeMeta = getAnnouncementTypeMeta(item.type);
  const TypeIcon = typeMeta.icon;

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-2xl border bg-white shadow-sm transition-all hover:shadow-md ${
        item.isPinned
          ? "border-primary/40 ring-1 ring-primary/15"
          : "border-line"
      }`}
    >
      <div className={`h-1.5 w-full ${typeMeta.accentBar}`} />

      <div className="flex flex-1 flex-col p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ${typeMeta.badgeClasses}`}
          >
            <TypeIcon className="size-3.5" />
            {isArabic ? typeMeta.labelAr : typeMeta.labelEn}
          </span>

          <span className="inline-flex items-center gap-1 rounded-full bg-page px-2.5 py-1 text-xs font-semibold text-ink">
            {item.classroom ? (
              <>
                <Shapes className="size-3.5 text-primary" />
                {item.classroom.name}
              </>
            ) : (
              <>
                <Globe className="size-3.5 text-muted" />
                {copy.allClasses}
              </>
            )}
          </span>

          {item.isPinned && (
            <span className="ms-auto inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-stat-orange">
              <Pin className="size-3.5" />
              {copy.pinnedBadge}
            </span>
          )}
        </div>

        <h2 className="mt-3 text-lg font-bold leading-snug text-ink">
          {item.title}
        </h2>
        <p className="mt-2 line-clamp-3 flex-1 whitespace-pre-line text-sm leading-relaxed text-muted">
          {item.content}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <span className="inline-flex items-center gap-1.5 text-xs text-muted">
            <Clock className="size-3.5" />
            {formatAnnouncementDate(item.createdAt, isArabic)}
          </span>

          <div className="flex items-center gap-1 text-muted">
            <button
              type="button"
              disabled={togglingPin}
              onClick={() => onTogglePin(item)}
              title={item.isPinned ? copy.actions.unpin : copy.actions.pinTitle}
              className={`rounded-lg p-2 transition-colors disabled:opacity-50 ${
                item.isPinned
                  ? "text-stat-orange hover:bg-amber-50"
                  : "hover:bg-page hover:text-ink"
              }`}
            >
              {item.isPinned ? (
                <PinOff className="size-4" />
              ) : (
                <Pin className="size-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onView(item)}
              title={copy.actions.viewDetails}
              className="rounded-lg p-2 transition-colors hover:bg-page hover:text-ink"
            >
              <Eye className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => onEdit(item)}
              title={copy.actions.edit}
              className="rounded-lg p-2 transition-colors hover:bg-page hover:text-ink"
            >
              <Pencil className="size-4" />
            </button>

            <button
              type="button"
              onClick={() => onDelete(item)}
              title={copy.actions.delete}
              className="rounded-lg p-2 transition-colors hover:bg-red-50 hover:text-absent"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
