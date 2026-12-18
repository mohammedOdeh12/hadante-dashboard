"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Baby,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Film,
  Globe,
  Image as ImageIcon,
  ImagePlus,
  Images,
  Layers,
  Pencil,
  Plus,
  Shapes,
  Trash2,
  X,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { useDebounce } from "@/hooks/useDebounce";
import { mediaService } from "@/services/media.service";
import type {
  AlbumMediaItem,
  ChildMediaAlbum,
  ChildMediaType,
  MediaChildSummary,
  MediaClassroomSummary,
} from "@/types";
import { LoadingBox } from "@/components/dashboard/LoadingBox";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchInput } from "@/components/ui/SearchInput";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { MediaFormModal, type MediaModalMode } from "./MediaFormModal";
import { MediaPreview } from "./MediaPreview";
import { formatAlbumCountLabel, getMediaScopeLabel } from "./mediaHelpers";

type DeleteTarget =
  | { kind: "album"; album: ChildMediaAlbum }
  | { kind: "item"; item: AlbumMediaItem; albumTitle: string }
  | null;

export function MediaView() {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";

  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [classroomFilter, setClassroomFilter] = useState("");
  const [childFilter, setChildFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const debouncedSearch = useDebounce(search);

  const [formModal, setFormModal] = useState<{
    open: boolean;
    mode: MediaModalMode;
    album: ChildMediaAlbum | null;
  }>({ open: false, mode: "create", album: null });

  const [activeAlbumId, setActiveAlbumId] = useState<string | null>(null);
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const classroomsQuery = useAsync(() => mediaService.listClassrooms(), []);
  const childrenQuery = useAsync(() => mediaService.listChildren(), []);
  const albumsQuery = useAsync(
    () =>
      mediaService.listAlbums({
        classroomId: classroomFilter || undefined,
        childId: childFilter || undefined,
        date: dateFilter || undefined,
        mediaType: (typeFilter || undefined) as ChildMediaType | undefined,
      }),
    [classroomFilter, childFilter, dateFilter, typeFilter]
  );

  const allAlbums = useMemo(() => albumsQuery.data ?? [], [albumsQuery.data]);
  const childrenList = useMemo(() => childrenQuery.data ?? [], [childrenQuery.data]);

  const activeAlbum = useMemo(
    () => allAlbums.find((a) => a.id === activeAlbumId) ?? null,
    [allAlbums, activeAlbumId]
  );

  const safeSlideIndex = activeAlbum
    ? Math.min(activeSlideIndex, Math.max(activeAlbum.items.length - 1, 0))
    : 0;
  const activeItem = activeAlbum?.items[safeSlideIndex] ?? null;

  useEffect(() => {
    if (!activeAlbum) return;
    const total = activeAlbum.items.length;

    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setActiveAlbumId(null);
      } else if (total > 1 && e.key === "ArrowRight") {
        setActiveSlideIndex((prev) =>
          isArabic ? (prev - 1 + total) % total : (prev + 1) % total
        );
      } else if (total > 1 && e.key === "ArrowLeft") {
        setActiveSlideIndex((prev) =>
          isArabic ? (prev + 1) % total : (prev - 1 + total) % total
        );
      }
    }

    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [activeAlbum, isArabic]);

  const classrooms = useMemo(() => {
    const map = new Map<string, MediaClassroomSummary>();
    for (const c of classroomsQuery.data ?? []) map.set(c.id, c);
    for (const a of allAlbums) {
      if (a.classroom && !map.has(a.classroom.id)) map.set(a.classroom.id, a.classroom);
    }
    return Array.from(map.values());
  }, [classroomsQuery.data, allAlbums]);

  const filteredAlbums = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return allAlbums;
    return allAlbums.filter((album) => {
      const haystack = [
        album.title,
        album.caption,
        album.child?.name ?? "",
        album.classroom?.name ?? "",
        album.date,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [allAlbums, debouncedSearch]);

  const totalImages = filteredAlbums.reduce((sum, a) => sum + a.imagesCount, 0);
  const totalVideos = filteredAlbums.reduce((sum, a) => sum + a.videosCount, 0);
  const classroomAlbumsCount = filteredAlbums.filter((a) => a.classroom !== null).length;

  const typeOptions = useMemo(
    () => [
      { value: "", label: isArabic ? "كل الألبومات" : "All albums" },
      { value: "image", label: isArabic ? "تحتوي صوراً" : "With photos" },
      { value: "video", label: isArabic ? "تحتوي فيديو" : "With videos" },
    ],
    [isArabic]
  );

  const classroomOptions = useMemo(
    () => [
      { value: "", label: isArabic ? "جميع الصفوف" : "All classes" },
      ...classrooms.map((c) => ({ value: c.id, label: c.name })),
    ],
    [classrooms, isArabic]
  );

  const childOptions = useMemo(
    () => [
      { value: "", label: isArabic ? "جميع الأطفال" : "All children" },
      ...childrenList.map((c: MediaChildSummary) => ({ value: c.id, label: c.name })),
    ],
    [childrenList, isArabic]
  );

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    try {
      if (deleteTarget.kind === "album") {
        await mediaService.removeAlbum(deleteTarget.album.id);
        if (activeAlbumId === deleteTarget.album.id) setActiveAlbumId(null);
      } else {
        await mediaService.removeItem(deleteTarget.item.id);
      }
      setDeleteTarget(null);
      albumsQuery.reload();
    } catch (err) {
      setDeleteTarget(null);
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر إتمام عملية الحذف"
            : "Failed to delete"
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
            {isArabic ? "الألبوم والوسائط" : "Media Albums"}
          </h1>
          <p className="mt-1 text-muted">
            {isArabic
              ? "أرسل عدة صور وفيديوهات معاً كألبوم واحد بعنوان ووصف للطفل أو الصف"
              : "Send multiple photos and videos together as a single album to a child or class"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setFormModal({ open: true, mode: "create", album: null })}
          className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-base font-bold text-white shadow-md transition-colors hover:bg-primary/90 active:scale-95"
        >
          {isArabic ? "إنشاء ألبوم" : "New Album"}
                    <Plus className="size-5" />

        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <Images className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">{isArabic ? "الألبومات" : "Albums"}</p>
            <p className="text-2xl font-bold text-ink">{filteredAlbums.length}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-present">
            <ImageIcon className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">{isArabic ? "إجمالي الصور" : "Photos"}</p>
            <p className="text-2xl font-bold text-ink">{totalImages}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
            <Film className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "إجمالي الفيديوهات" : "Videos"}
            </p>
            <p className="text-2xl font-bold text-ink">{totalVideos}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <Shapes className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "ألبومات الصفوف" : "Class Albums"}
            </p>
            <p className="text-2xl font-bold text-ink">{classroomAlbumsCount}</p>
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

      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={
              isArabic
                ? "ابحث بعنوان الألبوم، الوصف، الطفل، أو الصف..."
                : "Search by title, caption, child, or class..."
            }
            className="min-w-56 flex-1 lg:max-w-sm"
          />

          <SelectDropdown
            value={typeFilter}
            onChange={setTypeFilter}
            options={typeOptions}
            className="min-w-36"
            triggerClassName="h-12 bg-white font-semibold"
          />

          <SelectDropdown
            value={classroomFilter}
            onChange={setClassroomFilter}
            options={classroomOptions}
            className="min-w-40"
            triggerClassName="h-12 bg-white font-semibold"
          />

          <SelectDropdown
            value={childFilter}
            onChange={setChildFilter}
            options={childOptions}
            className="min-w-40"
            triggerClassName="h-12 bg-white font-semibold"
          />

          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="h-12 rounded-xl border border-line bg-page px-3 text-sm font-semibold text-ink outline-none focus:border-primary focus:bg-white"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter("")}
                className="h-12 rounded-xl border border-line px-3 text-xs font-bold text-muted hover:bg-page hover:text-ink"
              >
                {isArabic ? "مسح" : "Clear"}
              </button>
            )}
          </div>
        </div>
      </div>

      {albumsQuery.error || !albumsQuery.data ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
          <LoadingBox error={albumsQuery.error} onRetry={albumsQuery.reload} />
        </div>
      ) : filteredAlbums.length === 0 ? (
        <div className="rounded-2xl border border-line bg-white py-16 text-center shadow-sm">
          <p className="text-muted">
            {isArabic ? "لا توجد ألبومات مطابقة حالياً" : "No albums found"}
          </p>
        </div>
      ) : (
        <div
          className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 ${
            albumsQuery.loading ? "opacity-60 transition-opacity" : "transition-opacity"
          }`}
        >
          {filteredAlbums.map((album) => {
            const cover = album.coverItem;
            const scopeLabel = getMediaScopeLabel(album, isArabic);
            const countLabel = formatAlbumCountLabel(
              album.imagesCount,
              album.videosCount,
              isArabic
            );

            return (
              <article
                key={album.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white shadow-sm transition-all hover:border-primary/40 hover:shadow-md"
              >
                <button
                  type="button"
                  onClick={() => {
                    setActiveAlbumId(album.id);
                    setActiveSlideIndex(0);
                  }}
                  className="relative block h-52 w-full overflow-hidden text-start focus:outline-none"
                >
                  {cover ? (
                    <MediaPreview
                      url={cover.mediaUrl}
                      type={cover.mediaType}
                      alt={album.title || scopeLabel}
                      mode="card"
                      className="h-full w-full"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-page text-muted">
                      <Images className="size-10 opacity-40" />
                    </div>
                  )}

                  <span className="absolute inset-s-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-xs">
                    <Layers className="size-3" />
                    {countLabel}
                  </span>

                  {album.itemsCount > 1 && (
                    <span className="absolute inset-e-3 bottom-3 rounded-full bg-white/95 px-2 py-0.5 text-[11px] font-bold text-primary shadow-xs">
                      +{album.itemsCount - 1}
                    </span>
                  )}
                </button>

                <div className="flex flex-1 flex-col p-4">
                  <span className="inline-flex w-fit items-center gap-1 rounded-full bg-page px-2 py-0.5 text-[11px] font-semibold text-ink">
                    {album.child ? (
                      <Baby className="size-3 text-primary" />
                    ) : album.classroom ? (
                      <Shapes className="size-3 text-primary" />
                    ) : (
                      <Globe className="size-3 text-muted" />
                    )}
                    <span className="max-w-44 truncate">{scopeLabel}</span>
                  </span>

                  <h3 className="mt-2 truncate text-sm font-bold text-ink">
                    {album.title || (isArabic ? "ألبوم بدون عنوان" : "Untitled album")}
                  </h3>

                  {album.caption && (
                    <p className="mt-1 line-clamp-2 flex-1 text-xs text-muted">
                      {album.caption}
                    </p>
                  )}

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
                    <span
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-muted"
                      dir="ltr"
                    >
                      <Calendar className="size-3.5" />
                      {album.date}
                    </span>

                    <div className="flex items-center gap-0.5 text-muted">
                      <button
                        type="button"
                        onClick={() =>
                          setFormModal({ open: true, mode: "add-items", album })
                        }
                        title={isArabic ? "إضافة صور/فيديو" : "Add items"}
                        className="rounded-lg p-1.5 transition-colors hover:bg-primary-soft hover:text-primary"
                      >
                        <ImagePlus className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormModal({ open: true, mode: "edit", album })}
                        title={isArabic ? "تعديل الألبوم" : "Edit album"}
                        className="rounded-lg p-1.5 transition-colors hover:bg-page hover:text-ink"
                      >
                        <Pencil className="size-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: "album", album })}
                        title={isArabic ? "حذف الألبوم" : "Delete album"}
                        className="rounded-lg p-1.5 transition-colors hover:bg-red-50 hover:text-absent"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <MediaFormModal
        open={formModal.open}
        mode={formModal.mode}
        album={formModal.album}
        classrooms={classrooms}
        childrenList={childrenList}
        defaultClassroomId={classroomFilter || undefined}
        defaultChildId={childFilter || undefined}
        onClose={() => setFormModal({ open: false, mode: "create", album: null })}
        onSaved={() => {
          setFormModal({ open: false, mode: "create", album: null });
          albumsQuery.reload();
        }}
      />

      {activeAlbum && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-100 flex items-center justify-center p-4"
        >
          <div
            onClick={() => setActiveAlbumId(null)}
            aria-hidden="true"
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
          />

          <div className="relative z-10 max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-line bg-white p-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3">
              <div className="min-w-0">
                <h2 className="truncate text-lg font-bold text-ink">
                  {activeAlbum.title ||
                    (isArabic ? "عرض الألبوم" : "Album Preview")}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted">
                  <span className="font-semibold text-primary">
                    {getMediaScopeLabel(activeAlbum, isArabic)}
                  </span>
                  <span dir="ltr">• {activeAlbum.date}</span>
                  <span>
                    •{" "}
                    {formatAlbumCountLabel(
                      activeAlbum.imagesCount,
                      activeAlbum.videosCount,
                      isArabic
                    )}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setActiveAlbumId(null)}
                aria-label="Close"
                className="rounded-lg p-1.5 text-muted hover:bg-page hover:text-ink"
              >
                <X className="size-5" />
              </button>
            </div>

            {activeItem ? (
              <div className="relative mt-4 overflow-hidden rounded-2xl border border-line bg-black/5">
                <MediaPreview
                  url={activeItem.mediaUrl}
                  type={activeItem.mediaType}
                  alt={activeAlbum.title || "Media"}
                  mode="lightbox"
                />

                {activeAlbum.items.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlideIndex(
                          (prev) =>
                            (prev - 1 + activeAlbum.items.length) %
                            activeAlbum.items.length
                        )
                      }
                      aria-label={isArabic ? "السابق" : "Previous"}
                      className="absolute inset-s-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-md hover:bg-white"
                    >
                      <ChevronRight className="size-5 ltr:rotate-180" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSlideIndex(
                          (prev) => (prev + 1) % activeAlbum.items.length
                        )
                      }
                      aria-label={isArabic ? "التالي" : "Next"}
                      className="absolute inset-e-3 top-1/2 flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-ink shadow-md hover:bg-white"
                    >
                      <ChevronLeft className="size-5 ltr:rotate-180" />
                    </button>

                    <span
                      dir="ltr"
                      className="absolute bottom-3 inset-s-1/2 -translate-x-1/2 rounded-full bg-black/65 px-3 py-1 text-xs font-bold text-white"
                    >
                      {safeSlideIndex + 1} / {activeAlbum.items.length}
                    </span>
                  </>
                )}
              </div>
            ) : (
              <div className="mt-4 rounded-2xl border border-line bg-page py-16 text-center text-sm text-muted">
                {isArabic
                  ? "هذا الألبوم فارغ حالياً — اضغط «إضافة المزيد» لرفع ملفات جديدة"
                  : "This album is currently empty"}
              </div>
            )}

            {activeAlbum.items.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
                {activeAlbum.items.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSlideIndex(idx)}
                    className={`relative h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition-all ${
                      idx === safeSlideIndex
                        ? "border-primary shadow-sm"
                        : "border-transparent opacity-65 hover:opacity-100"
                    }`}
                  >
                    <MediaPreview
                      url={item.mediaUrl}
                      type={item.mediaType}
                      alt={`${idx + 1}`}
                      mode="card"
                      className="h-full w-full"
                    />
                  </button>
                ))}
              </div>
            )}

            {activeAlbum.caption && (
              <p className="mt-4 whitespace-pre-line rounded-xl bg-page p-3.5 text-sm leading-relaxed text-ink">
                {activeAlbum.caption}
              </p>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-line pt-4">
              <div className="flex flex-wrap items-center gap-2">
                {activeItem && (
                  <>
                    <a
                      href={activeItem.mediaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line px-3.5 text-xs font-bold text-ink hover:bg-page"
                    >
                      <ExternalLink className="size-4" />
                      {isArabic ? "فتح الأصلي" : "Open Original"}
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        setDeleteTarget({
                          kind: "item",
                          item: activeItem,
                          albumTitle: activeAlbum.title,
                        })
                      }
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-absent/30 bg-red-50 px-3.5 text-xs font-bold text-absent hover:bg-red-100"
                    >
                      <Trash2 className="size-4" />
                      {isArabic ? "حذف هذه الصورة" : "Delete This Item"}
                    </button>
                  </>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setFormModal({ open: true, mode: "add-items", album: activeAlbum })
                  }
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-primary/30 bg-primary-soft px-4 text-xs font-bold text-primary hover:bg-primary hover:text-white"
                >
                  <ImagePlus className="size-4" />
                  {isArabic ? "إضافة المزيد" : "Add More"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setFormModal({ open: true, mode: "edit", album: activeAlbum })
                  }
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-white hover:bg-primary/90"
                >
                  <Pencil className="size-4" />
                  {isArabic ? "تعديل الألبوم" : "Edit Album"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        variant="danger"
        icon={<Trash2 className="size-6" strokeWidth={2} />}
        title={
          deleteTarget?.kind === "item"
            ? isArabic
              ? "حذف الملف من الألبوم"
              : "Delete Item from Album"
            : isArabic
              ? "حذف الألبوم بالكامل"
              : "Delete Entire Album"
        }
        description={
          deleteTarget?.kind === "item"
            ? isArabic
              ? "هل أنت متأكد من حذف هذا الملف فقط؟ باقي ملفات الألبوم ستبقى كما هي."
              : "Are you sure you want to delete only this item? Other album items will remain."
            : deleteTarget?.kind === "album"
              ? isArabic
                ? `هل أنت متأكد من حذف ألبوم "${deleteTarget.album.title || "بدون عنوان"}" وجميع ملفاته (${deleteTarget.album.itemsCount})؟`
                : `Are you sure you want to delete "${deleteTarget.album.title || "Untitled"}" and all its ${deleteTarget.album.itemsCount} items?`
              : ""
        }
        confirmLabel={isArabic ? "حذف" : "Delete"}
        cancelLabel={isArabic ? "إلغاء" : "Cancel"}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
