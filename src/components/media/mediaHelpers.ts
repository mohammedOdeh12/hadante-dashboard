import type {
  ChildMediaType,
  MediaChildSummary,
  MediaClassroomSummary,
} from "@/types";

export function getTodayDateString(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function detectMediaTypeFromUrl(url: string): ChildMediaType | null {
  const clean = url.trim().split("?")[0].split("#")[0].toLowerCase();
  if (/\.(mp4|mov|webm|m4v|avi|mkv|ogv)$/.test(clean)) return "video";
  if (/\.(jpg|jpeg|png|webp|gif|bmp|avif|svg)$/.test(clean)) return "image";
  return null;
}

export function getMediaScopeLabel(
  scope: {
    child: MediaChildSummary | null;
    classroom: MediaClassroomSummary | null;
  },
  isArabic: boolean
): string {
  if (scope.child && scope.classroom) {
    return `${scope.child.name} • ${scope.classroom.name}`;
  }
  if (scope.child) return scope.child.name;
  if (scope.classroom) return scope.classroom.name;
  return isArabic ? "عام للحضانة" : "General Nursery";
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatAlbumCountLabel(
  imagesCount: number,
  videosCount: number,
  isArabic: boolean
): string {
  const parts: string[] = [];
  if (imagesCount > 0) {
    parts.push(
      isArabic
        ? imagesCount === 1
          ? "صورة واحدة"
          : `${imagesCount} صور`
        : `${imagesCount} ${imagesCount === 1 ? "photo" : "photos"}`
    );
  }
  if (videosCount > 0) {
    parts.push(
      isArabic
        ? videosCount === 1
          ? "فيديو واحد"
          : `${videosCount} فيديو`
        : `${videosCount} ${videosCount === 1 ? "video" : "videos"}`
    );
  }
  return parts.join(" • ") || (isArabic ? "فارغ" : "Empty");
}
