"use client";

import { useEffect, useState } from "react";
import { Loader2, Pin, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { announcementsService } from "@/services/announcements.service";
import type {
  Announcement,
  AnnouncementClassroomSummary,
  AnnouncementType,
} from "@/types";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import {
  ANNOUNCEMENT_TYPE_VALUES,
  getAnnouncementTypeMeta,
} from "./announcementHelpers";
import { announcementsCopy } from "./announcements.copy";

interface AnnouncementFormModalProps {
  open: boolean;
  announcement: Announcement | null;
  classrooms: AnnouncementClassroomSummary[];
  onClose: () => void;
  onSaved: () => void;
}

interface AnnouncementFormContentProps {
  announcement: Announcement | null;
  classrooms: AnnouncementClassroomSummary[];
  onClose: () => void;
  onSaved: () => void;
}

export function AnnouncementFormModal({
  open,
  announcement,
  classrooms,
  onClose,
  onSaved,
}: AnnouncementFormModalProps) {
  if (!open) return null;

  return (
    <AnnouncementFormContent
      key={announcement ? `ann-edit-${announcement.id}` : "ann-create"}
      announcement={announcement}
      classrooms={classrooms}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function AnnouncementFormContent({
  announcement,
  classrooms,
  onClose,
  onSaved,
}: AnnouncementFormContentProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const copy = announcementsCopy[isArabic ? "ar" : "en"];
  const formCopy = copy.form;
  const isEdit = Boolean(announcement);

  const [title, setTitle] = useState(announcement?.title ?? "");
  const [content, setContent] = useState(announcement?.content ?? "");
  const [type, setType] = useState<AnnouncementType>(
    announcement?.type ?? "general"
  );
  const [classroomId, setClassroomId] = useState(
    announcement?.classroom?.id ?? ""
  );
  const [isPinned, setIsPinned] = useState(Boolean(announcement?.isPinned));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, saving]);

  const typeOptions = ANNOUNCEMENT_TYPE_VALUES.map((value) => {
    const meta = getAnnouncementTypeMeta(value);
    return {
      value,
      label: isArabic ? meta.labelAr : meta.labelEn,
    };
  });

  const audienceOptions = [
    {
      value: "",
      label: formCopy.allNurseryClasses,
    },
    ...classrooms.map((c) => ({
      value: c.id,
      label: c.name,
    })),
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedContent = content.trim();

    if (!trimmedTitle) {
      setError(formCopy.errors.titleRequired);
      return;
    }
    if (!trimmedContent) {
      setError(formCopy.errors.contentRequired);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload = {
        title: trimmedTitle,
        content: trimmedContent,
        type,
        isPinned,
        classroomId: classroomId || null,
      };

      if (announcement) {
        await announcementsService.update(announcement.id, payload);
      } else {
        await announcementsService.create(payload);
      }
      onSaved();
    } catch (err) {
      setError(
        err instanceof Error && err.message ? err.message : formCopy.errors.save
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-100 flex items-center justify-center p-4"
    >
      <div
        onClick={() => {
          if (!saving) onClose();
        }}
        aria-hidden="true"
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-line pb-4">
          <h2 className="text-xl font-bold text-ink">
            {isEdit ? formCopy.editTitle : formCopy.createTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={copy.actions.close}
            className="rounded-lg p-1.5 text-muted hover:bg-page hover:text-ink disabled:opacity-50"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-absent/30 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-absent">
              {error}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">
                {formCopy.typeLabel}
              </label>
              <div className={saving ? "pointer-events-none opacity-60" : ""}>
                <SelectDropdown
                  value={type}
                  onChange={(val) => setType(val as AnnouncementType)}
                  options={typeOptions}
                  className="w-full"
                  triggerClassName="h-11 bg-page/40 font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">
                {formCopy.audienceLabel}
              </label>
              <div className={saving ? "pointer-events-none opacity-60" : ""}>
                <SelectDropdown
                  value={classroomId}
                  onChange={setClassroomId}
                  options={audienceOptions}
                  className="w-full"
                  triggerClassName="h-11 bg-page/40 font-semibold"
                />
              </div>
            </div>
          </div>

          <div>
            <label
              htmlFor="ann-title"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              {formCopy.titleLabel}
            </label>
            <input
              id="ann-title"
              type="text"
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={saving}
              placeholder={formCopy.titlePlaceholder}
              className="h-11 w-full rounded-xl border border-line bg-page/40 px-3.5 text-sm text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="ann-content"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              {formCopy.contentLabel}
            </label>
            <textarea
              id="ann-content"
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={saving}
              placeholder={formCopy.contentPlaceholder}
              className="w-full resize-y rounded-xl border border-line bg-page/40 p-3 text-sm leading-relaxed text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-line bg-page/50 px-3.5 py-2.5 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={isPinned}
              onChange={(e) => setIsPinned(e.target.checked)}
              disabled={saving}
              className="size-4 accent-primary"
            />
            <Pin className="size-4 text-primary" />
            <span>{formCopy.pinToTop}</span>
          </label>
        </div>

        <div className="mt-6 flex justify-end gap-2.5 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-10 rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page disabled:opacity-50"
          >
            {copy.actions.cancel}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white hover:bg-primary/90 disabled:opacity-60"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            {isEdit ? formCopy.saveChanges : formCopy.publish}
          </button>
        </div>
      </form>
    </div>
  );
}
