"use client";

import { useEffect, useRef, useState } from "react";
import {
  Film,
  Image as ImageIcon,
  Link2,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { mediaService } from "@/services/media.service";
import type {
  ChildMediaAlbum,
  ChildMediaType,
  MediaChildSummary,
  MediaClassroomSummary,
} from "@/types";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { MediaPreview } from "./MediaPreview";
import {
  detectMediaTypeFromUrl,
  formatFileSize,
  getTodayDateString,
} from "./mediaHelpers";

export type MediaModalMode = "create" | "edit" | "add-items";
type MediaScope = "classroom" | "child" | "general" | "both";
type SourceMode = "file" | "url";

const MAX_FILES_PER_BATCH = 15;

interface QueuedFile {
  id: string;
  file: File;
  previewUrl: string;
  mediaType: ChildMediaType;
}

interface QueuedUrl {
  id: string;
  url: string;
  mediaType: ChildMediaType;
}

interface MediaFormModalProps {
  open: boolean;
  mode: MediaModalMode;
  album: ChildMediaAlbum | null;
  classrooms: MediaClassroomSummary[];
  childrenList: MediaChildSummary[];
  defaultClassroomId?: string;
  defaultChildId?: string;
  onClose: () => void;
  onSaved: () => void;
}

function getInitialScope(
  album: ChildMediaAlbum | null,
  defaultClassroomId?: string,
  defaultChildId?: string
): MediaScope {
  if (album) {
    if (album.child && album.classroom) return "both";
    if (album.child) return "child";
    if (album.classroom) return "classroom";
    return "general";
  }
  if (defaultChildId) return "child";
  if (defaultClassroomId) return "classroom";
  return "child";
}

export function MediaFormModal(props: MediaFormModalProps) {
  if (!props.open) return null;

  return (
    <MediaFormContent
      key={`${props.mode}-${props.album?.id ?? "new"}-${props.defaultClassroomId ?? "all"}-${props.defaultChildId ?? "all"}`}
      {...props}
    />
  );
}

function MediaFormContent({
  mode,
  album,
  classrooms,
  childrenList,
  defaultClassroomId,
  defaultChildId,
  onClose,
  onSaved,
}: MediaFormModalProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const showUploadSection = mode === "create" || mode === "add-items";
  const showMetadataSection = mode === "create" || mode === "edit";

  const [sourceMode, setSourceMode] = useState<SourceMode>("file");
  const [queuedFiles, setQueuedFiles] = useState<QueuedFile[]>([]);
  const [queuedUrls, setQueuedUrls] = useState<QueuedUrl[]>([
    { id: "url-0", url: "", mediaType: "image" },
  ]);

  const [scope, setScope] = useState<MediaScope>(
    getInitialScope(album, defaultClassroomId, defaultChildId)
  );
  const [classroomId, setClassroomId] = useState(
    album?.classroom?.id ?? defaultClassroomId ?? classrooms[0]?.id ?? ""
  );
  const [childId, setChildId] = useState(album?.child?.id ?? defaultChildId ?? "");
  const [date, setDate] = useState(album?.date ?? getTodayDateString());
  const [title, setTitle] = useState(album?.title ?? "");
  const [caption, setCaption] = useState(album?.caption ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const objectUrlsRef = useRef<Set<string>>(new Set());
  const fileInputRef = useRef<HTMLInputElement>(null);
  const urlCounterRef = useRef(1);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      for (const u of urls) URL.revokeObjectURL(u);
      urls.clear();
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, saving]);

  function handleFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(e.target.files ?? []);
    if (picked.length === 0) return;

    const valid = picked.filter(
      (f) => f.type.startsWith("image/") || f.type.startsWith("video/")
    );
    if (valid.length < picked.length) {
      setError(
        isArabic
          ? "تم تجاهل الملفات غير المدعومة (صور وفيديو فقط)"
          : "Unsupported files were skipped (images and videos only)"
      );
    } else {
      setError(null);
    }

    const remaining = MAX_FILES_PER_BATCH - queuedFiles.length;
    if (remaining <= 0) {
      setError(
        isArabic
          ? `الحد الأقصى ${MAX_FILES_PER_BATCH} ملفاً في الدفعة الواحدة`
          : `Maximum ${MAX_FILES_PER_BATCH} files per batch`
      );
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const accepted = valid.slice(0, remaining);
    if (valid.length > remaining) {
      setError(
        isArabic
          ? `تم إضافة أول ${remaining} ملفاً (الحد الأقصى ${MAX_FILES_PER_BATCH} في الدفعة)`
          : `Added first ${remaining} files (max ${MAX_FILES_PER_BATCH} per batch)`
      );
    }

    const nextEntries: QueuedFile[] = accepted.map((file, idx) => {
      const previewUrl = URL.createObjectURL(file);
      objectUrlsRef.current.add(previewUrl);
      return {
        id: `${Date.now()}-${idx}-${file.name}`,
        file,
        previewUrl,
        mediaType: file.type.startsWith("video/") ? "video" : "image",
      };
    });

    setQueuedFiles((prev) => [...prev, ...nextEntries]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function removeQueuedFile(id: string) {
    setQueuedFiles((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        objectUrlsRef.current.delete(target.previewUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  }

  function clearAllFiles() {
    for (const u of objectUrlsRef.current) URL.revokeObjectURL(u);
    objectUrlsRef.current.clear();
    setQueuedFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function addUrlRow() {
    const nextId = `url-${urlCounterRef.current++}`;
    setQueuedUrls((prev) => [...prev, { id: nextId, url: "", mediaType: "image" }]);
  }

  const classroomOptions = [
    { value: "", label: isArabic ? "اختر الصف..." : "Select class..." },
    ...classrooms.map((c) => ({ value: c.id, label: c.name })),
  ];

  const childOptions = [
    { value: "", label: isArabic ? "اختر الطفل..." : "Select child..." },
    ...childrenList.map((c) => ({
      value: c.id,
      label: c.classroom ? `${c.name} — ${c.classroom.name}` : c.name,
    })),
  ];

  const totalFilesSize = queuedFiles.reduce((sum, q) => sum + q.file.size, 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    const files = sourceMode === "file" ? queuedFiles.map((q) => q.file) : [];
    const externalItems =
      sourceMode === "url"
        ? queuedUrls
            .map((u) => ({ mediaUrl: u.url.trim(), mediaType: u.mediaType }))
            .filter((u) => u.mediaUrl.length > 0)
        : [];

    if (showUploadSection && files.length === 0 && externalItems.length === 0) {
      setError(
        isArabic
          ? "يرجى اختيار صورة أو فيديو واحد على الأقل"
          : "Please select at least one photo or video"
      );
      return;
    }

    if (showMetadataSection) {
      if (!date) {
        setError(isArabic ? "يرجى تحديد التاريخ" : "Please select a date");
        return;
      }
      if ((scope === "classroom" || scope === "both") && !classroomId) {
        setError(isArabic ? "يرجى اختيار الصف" : "Please select a class");
        return;
      }
      if ((scope === "child" || scope === "both") && !childId) {
        setError(isArabic ? "يرجى اختيار الطفل" : "Please select a child");
        return;
      }
    }

    const nextChildId = scope === "child" || scope === "both" ? childId : null;
    const nextClassroomId =
      scope === "classroom" || scope === "both" ? classroomId : null;

    setSaving(true);
    setError(null);
    try {
      if (mode === "edit" && album) {
        await mediaService.updateAlbum(album.id, {
          date,
          title: title.trim(),
          caption: caption.trim(),
          childId: nextChildId,
          classroomId: nextClassroomId,
        });
      } else if (mode === "add-items" && album) {
        await mediaService.addItemsToAlbum(album.id, {
          files,
          externalItems,
        });
      } else {
        await mediaService.createAlbum({
          files,
          externalItems,
          date,
          title: title.trim() || undefined,
          caption: caption.trim() || undefined,
          childId: nextChildId,
          classroomId: nextClassroomId,
        });
      }
      onSaved();
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر حفظ الألبوم"
            : "Failed to save album"
      );
    } finally {
      setSaving(false);
    }
  }

  const heading =
    mode === "edit"
      ? isArabic
        ? "تعديل بيانات الألبوم"
        : "Edit Album Details"
      : mode === "add-items"
        ? isArabic
          ? "إضافة صور أو فيديوهات للألبوم"
          : "Add Photos or Videos to Album"
        : isArabic
          ? "إنشاء ألبوم جديد"
          : "Create New Album";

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
        className="relative z-10 max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-line pb-4">
          <h2 className="text-xl font-bold text-ink">{heading}</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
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

          {mode === "add-items" && album && (
            <div className="rounded-xl border border-primary/20 bg-primary-soft/40 px-3.5 py-2.5 text-xs text-ink">
              <span className="font-bold text-primary">
                {isArabic ? "الألبوم المحدد: " : "Selected album: "}
              </span>
              {album.title || (isArabic ? "ألبوم بدون عنوان" : "Untitled album")}{" "}
              <span className="text-muted">({album.date})</span>
            </div>
          )}

          {showUploadSection && (
            <div>
              <div className="mb-2 inline-flex rounded-xl border border-line bg-page p-1">
                <button
                  type="button"
                  onClick={() => setSourceMode("file")}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                    sourceMode === "file"
                      ? "bg-white text-primary shadow-xs"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  <Upload className="size-3.5" />
                  {isArabic ? "رفع ملفات متعددة" : "Upload Files"}
                </button>
                <button
                  type="button"
                  onClick={() => setSourceMode("url")}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors ${
                    sourceMode === "url"
                      ? "bg-white text-primary shadow-xs"
                      : "text-muted hover:text-ink"
                  }`}
                >
                  <Link2 className="size-3.5" />
                  {isArabic ? "روابط خارجية" : "External URLs"}
                </button>
              </div>

              {sourceMode === "file" ? (
                <div className="space-y-3">
                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-line bg-page/40 p-5 text-center transition-colors hover:border-primary/50 hover:bg-primary-soft/20">
                    <Upload className="size-7 text-primary" />
                    <p className="mt-2 text-sm font-bold text-ink">
                      {isArabic
                        ? `اضغط لاختيار صورة أو أكثر (حتى ${MAX_FILES_PER_BATCH} ملفاً)`
                        : `Click to select photos or videos (up to ${MAX_FILES_PER_BATCH})`}
                    </p>
                    <p className="mt-0.5 text-xs text-muted">
                      {isArabic
                        ? "يمكنك تحديد عدة صور وفيديوهات معاً لإرسالها كألبوم واحد للأهل"
                        : "Select multiple photos and videos together to send as one album"}
                    </p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/*,video/*"
                      disabled={saving}
                      onChange={handleFilesChange}
                      className="sr-only"
                    />
                  </label>

                  {queuedFiles.length > 0 && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-ink">
                          {isArabic
                            ? `تم اختيار ${queuedFiles.length} ملف (${formatFileSize(totalFilesSize)})`
                            : `${queuedFiles.length} selected (${formatFileSize(totalFilesSize)})`}
                        </span>
                        <button
                          type="button"
                          onClick={clearAllFiles}
                          className="font-bold text-absent hover:underline"
                        >
                          {isArabic ? "مسح الكل" : "Clear all"}
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                        {queuedFiles.map((qf) => (
                          <div
                            key={qf.id}
                            className="group relative overflow-hidden rounded-xl border border-line bg-page"
                          >
                            <MediaPreview
                              url={qf.previewUrl}
                              type={qf.mediaType}
                              alt={qf.file.name}
                              mode="card"
                              className="h-24 w-full"
                            />
                            <span
                              className={`absolute inset-s-1.5 top-1.5 inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                qf.mediaType === "video"
                                  ? "bg-purple-600/90 text-white"
                                  : "bg-white/90 text-ink"
                              }`}
                            >
                              {qf.mediaType === "video"
                                ? isArabic
                                  ? "فيديو"
                                  : "Video"
                                : isArabic
                                  ? "صورة"
                                  : "Photo"}
                            </span>
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => removeQueuedFile(qf.id)}
                              aria-label={isArabic ? "إزالة الملف" : "Remove file"}
                              className="absolute inset-e-1.5 top-1.5 flex size-6 items-center justify-center rounded-full bg-black/65 text-white transition-colors hover:bg-absent"
                            >
                              <X className="size-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-2.5">
                  {queuedUrls.map((row, idx) => (
                    <div key={row.id} className="flex flex-wrap items-center gap-2">
                      <input
                        type="url"
                        dir="ltr"
                        value={row.url}
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          const detected = detectMediaTypeFromUrl(nextVal);
                          setQueuedUrls((prev) =>
                            prev.map((item) =>
                              item.id === row.id
                                ? {
                                    ...item,
                                    url: nextVal,
                                    mediaType: detected ?? item.mediaType,
                                  }
                                : item
                            )
                          );
                        }}
                        disabled={saving}
                        placeholder={`https://example.com/item-${idx + 1}.jpg`}
                        className="h-10 min-w-48 flex-1 rounded-xl border border-line bg-page/40 px-3 text-sm text-ink outline-none focus:border-primary focus:bg-white"
                      />

                      <div className="inline-flex gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setQueuedUrls((prev) =>
                              prev.map((item) =>
                                item.id === row.id
                                  ? { ...item, mediaType: "image" }
                                  : item
                              )
                            )
                          }
                          className={`inline-flex h-10 items-center rounded-xl border px-2.5 text-xs font-bold ${
                            row.mediaType === "image"
                              ? "border-primary bg-primary-soft text-primary"
                              : "border-line bg-page text-muted"
                          }`}
                        >
                          <ImageIcon className="size-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setQueuedUrls((prev) =>
                              prev.map((item) =>
                                item.id === row.id
                                  ? { ...item, mediaType: "video" }
                                  : item
                              )
                            )
                          }
                          className={`inline-flex h-10 items-center rounded-xl border px-2.5 text-xs font-bold ${
                            row.mediaType === "video"
                              ? "border-primary bg-primary-soft text-primary"
                              : "border-line bg-page text-muted"
                          }`}
                        >
                          <Film className="size-4" />
                        </button>
                      </div>

                      {queuedUrls.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setQueuedUrls((prev) =>
                              prev.filter((item) => item.id !== row.id)
                            )
                          }
                          className="rounded-lg p-2 text-muted hover:bg-red-50 hover:text-absent"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      )}
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={addUrlRow}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-dashed border-primary/40 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary-soft/40"
                  >
                    <Plus className="size-3.5" />
                    {isArabic ? "إضافة رابط آخر" : "Add another URL"}
                  </button>
                </div>
              )}
            </div>
          )}

          {showMetadataSection && (
            <>
              <div>
                <span className="mb-1.5 block text-sm font-semibold text-ink">
                  {isArabic ? "إرسال الألبوم إلى" : "Send Album To"}
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: "child", ar: "طفل محدد", en: "Specific Child" },
                      { id: "classroom", ar: "صف جماعي", en: "Classroom" },
                      { id: "general", ar: "عام للحضانة", en: "General" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={saving}
                      onClick={() => setScope(opt.id)}
                      className={`h-10 rounded-xl border text-xs font-bold transition-colors ${
                        scope === opt.id
                          ? "border-primary bg-primary-soft text-primary"
                          : "border-line bg-page/50 text-muted hover:border-primary/40 hover:text-ink"
                      }`}
                    >
                      {isArabic ? opt.ar : opt.en}
                    </button>
                  ))}
                </div>
              </div>

              {(scope === "child" || scope === "both") && (
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-ink">
                    {isArabic ? "الطفل" : "Child"}
                  </label>
                  <div className={saving ? "pointer-events-none opacity-60" : ""}>
                    <SelectDropdown
                      value={childId}
                      onChange={setChildId}
                      options={childOptions}
                      className="w-full"
                      triggerClassName="h-11 bg-page/40 font-semibold"
                    />
                  </div>
                </div>
              )}

              {(scope === "classroom" || scope === "both") && (
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-ink">
                    {isArabic ? "الصف" : "Class"}
                  </label>
                  <div className={saving ? "pointer-events-none opacity-60" : ""}>
                    <SelectDropdown
                      value={classroomId}
                      onChange={setClassroomId}
                      options={classroomOptions}
                      className="w-full"
                      triggerClassName="h-11 bg-page/40 font-semibold"
                    />
                  </div>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="album-date"
                    className="mb-1.5 block text-sm font-semibold text-ink"
                  >
                    {isArabic ? "تاريخ النشاط" : "Activity Date"}
                  </label>
                  <input
                    id="album-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    disabled={saving}
                    className="h-11 w-full rounded-xl border border-line bg-page/40 px-3 text-sm font-semibold text-ink outline-none focus:border-primary focus:bg-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor="album-title"
                    className="mb-1.5 block text-sm font-semibold text-ink"
                  >
                    {isArabic ? "عنوان الألبوم" : "Album Title"}
                  </label>
                  <input
                    id="album-title"
                    type="text"
                    maxLength={150}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    disabled={saving}
                    placeholder={
                      isArabic ? "مثال: نشاط التلوين اليومي" : "e.g. Daily painting activity"
                    }
                    className="h-11 w-full rounded-xl border border-line bg-page/40 px-3.5 text-sm text-ink outline-none focus:border-primary focus:bg-white"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="album-caption"
                  className="mb-1.5 block text-sm font-semibold text-ink"
                >
                  {isArabic ? "وصف الألبوم (اختياري)" : "Caption (optional)"}
                </label>
                <textarea
                  id="album-caption"
                  rows={3}
                  value={caption}
                  onChange={(e) => setCaption(e.target.value)}
                  disabled={saving}
                  placeholder={
                    isArabic
                      ? "ملاحظة تظهر لولي الأمر أسفل الألبوم..."
                      : "Note shown to parents under the album..."
                  }
                  className="w-full resize-y rounded-xl border border-line bg-page/40 p-3 text-sm leading-relaxed text-ink outline-none focus:border-primary focus:bg-white"
                />
              </div>
            </>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-2.5 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-10 rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page disabled:opacity-50"
          >
            {isArabic ? "إلغاء" : "Cancel"}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white hover:bg-primary/90 disabled:opacity-60"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            {mode === "edit"
              ? isArabic
                ? "حفظ التعديلات"
                : "Save Changes"
              : mode === "add-items"
                ? isArabic
                  ? "إضافة للألبوم"
                  : "Add to Album"
                : isArabic
                  ? "نشر الألبوم"
                  : "Publish Album"}
          </button>
        </div>
      </form>
    </div>
  );
}
