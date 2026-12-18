import { api } from "@/lib/api/client";
import type {
  AddAlbumItemsInput,
  AlbumMediaItem,
  ChildMediaAlbum,
  ChildMediaFilters,
  ChildMediaType,
  CreateAlbumInput,
  ID,
  MediaChildSummary,
  MediaClassroomSummary,
  UpdateAlbumInput,
} from "@/types";

const ENDPOINT = "/nursery/child-media";
const ALBUMS_ENDPOINT = `${ENDPOINT}/albums`;

interface BackendClassroom {
  id: number | string;
  name?: string;
}

interface BackendChild {
  id: number | string;
  firstName?: string;
  lastName?: string;
  name?: string;
  classroom?: BackendClassroom | null;
}

interface BackendAlbumItem {
  id: number | string;
  mediaUrl?: string;
  mediaType?: ChildMediaType;
  date?: string | Date | null;
  createdAt?: string;
  updatedAt?: string;
}

interface BackendAlbum {
  id: number | string;
  title?: string | null;
  caption?: string | null;
  date?: string | Date | null;
  child?: BackendChild | null;
  classroom?: BackendClassroom | null;
  itemsCount?: number;
  imagesCount?: number;
  videosCount?: number;
  coverItem?: BackendAlbumItem | null;
  items?: BackendAlbumItem[];
  createdAt?: string;
  updatedAt?: string;
}

function extractList<T>(payload: unknown, keys: string[]): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(obj[key])) return obj[key] as T[];
    }
  }
  return [];
}

function extractSingle<T>(payload: unknown, keys: string[]): T {
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of keys) {
      if (obj[key] && typeof obj[key] === "object") return obj[key] as T;
    }
  }
  return payload as T;
}

function normalizeDate(value?: string | Date | null): string {
  if (!value) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).trim().slice(0, 10);
}

function mapClassroom(raw?: BackendClassroom | null): MediaClassroomSummary | null {
  if (!raw || raw.id == null) return null;
  return { id: String(raw.id), name: raw.name ?? `#${raw.id}` };
}

function mapChild(raw?: BackendChild | null): MediaChildSummary | null {
  if (!raw || raw.id == null) return null;
  const firstName = raw.firstName ?? "";
  const lastName = raw.lastName ?? "";
  const name = `${firstName} ${lastName}`.trim() || raw.name?.trim() || `#${raw.id}`;
  return {
    id: String(raw.id),
    firstName,
    lastName,
    name,
    classroom: mapClassroom(raw.classroom),
  };
}

function mapAlbumItem(raw: BackendAlbumItem): AlbumMediaItem {
  return {
    id: String(raw.id),
    mediaUrl: raw.mediaUrl ?? "",
    mediaType: raw.mediaType === "video" ? "video" : "image",
    date: normalizeDate(raw.date),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function mapAlbum(raw: BackendAlbum): ChildMediaAlbum {
  const items = Array.isArray(raw.items) ? raw.items.map(mapAlbumItem) : [];
  const imagesCount =
    typeof raw.imagesCount === "number"
      ? raw.imagesCount
      : items.filter((i) => i.mediaType === "image").length;
  const videosCount =
    typeof raw.videosCount === "number"
      ? raw.videosCount
      : items.filter((i) => i.mediaType === "video").length;

  return {
    id: String(raw.id),
    title: raw.title ?? "",
    caption: raw.caption ?? "",
    date: normalizeDate(raw.date),
    child: mapChild(raw.child),
    classroom: mapClassroom(raw.classroom),
    itemsCount: typeof raw.itemsCount === "number" ? raw.itemsCount : items.length,
    imagesCount,
    videosCount,
    coverItem: raw.coverItem ? mapAlbumItem(raw.coverItem) : (items[0] ?? null),
    items,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function buildAlbumFormData(input: CreateAlbumInput | AddAlbumItemsInput): FormData {
  const formData = new FormData();
  for (const file of input.files ?? []) {
    formData.append("files", file);
  }
  if (input.externalItems && input.externalItems.length > 0) {
    formData.append("externalItems", JSON.stringify(input.externalItems));
  }
  if ("date" in input) {
    formData.append("date", input.date);
    if (input.title !== undefined) formData.append("title", input.title.trim());
    if (input.caption !== undefined) formData.append("caption", input.caption.trim());
    if (input.childId !== undefined) {
      formData.append("childId", input.childId === null ? "null" : String(input.childId));
    }
    if (input.classroomId !== undefined) {
      formData.append(
        "classroomId",
        input.classroomId === null ? "null" : String(input.classroomId)
      );
    }
  }
  return formData;
}

export const mediaService = {
  async listAlbums(filters: ChildMediaFilters = {}): Promise<ChildMediaAlbum[]> {

    const params = new URLSearchParams();
    if (filters.childId) params.set("childId", String(filters.childId));
    if (filters.classroomId) params.set("classroomId", String(filters.classroomId));
    if (filters.date) params.set("date", filters.date);
    if (filters.mediaType) params.set("mediaType", filters.mediaType);

    const qs = params.toString() ? `?${params.toString()}` : "";
    const res = await api.get<unknown>(`${ALBUMS_ENDPOINT}${qs}`);
    return extractList<BackendAlbum>(res, ["data", "albums", "items"]).map(mapAlbum);
  },

  async createAlbum(input: CreateAlbumInput): Promise<ChildMediaAlbum> {
    const hasFiles = Boolean(input.files && input.files.length > 0);
    if (hasFiles) {
      const res = await api.post<unknown>(ALBUMS_ENDPOINT, buildAlbumFormData(input));
      return mapAlbum(extractSingle<BackendAlbum>(res, ["data", "album"]));
    }

    const res = await api.post<unknown>(ALBUMS_ENDPOINT, {
      date: input.date,
      title: input.title?.trim() || null,
      caption: input.caption?.trim() || null,
      childId: input.childId ? Number(input.childId) : null,
      classroomId: input.classroomId ? Number(input.classroomId) : null,
      items: input.externalItems ?? [],
    });
    return mapAlbum(extractSingle<BackendAlbum>(res, ["data", "album"]));
  },

  async updateAlbum(albumId: ID, input: UpdateAlbumInput): Promise<ChildMediaAlbum> {
    const payload: Record<string, unknown> = {};
    if (input.date !== undefined) payload.date = input.date;
    if (input.title !== undefined) payload.title = input.title.trim() || null;
    if (input.caption !== undefined) payload.caption = input.caption.trim() || null;
    if (input.childId !== undefined) {
      payload.childId = input.childId ? Number(input.childId) : null;
    }
    if (input.classroomId !== undefined) {
      payload.classroomId = input.classroomId ? Number(input.classroomId) : null;
    }

    const res = await api.put<unknown>(`${ALBUMS_ENDPOINT}/${albumId}`, payload);
    return mapAlbum(extractSingle<BackendAlbum>(res, ["data", "album"]));
  },

  async addItemsToAlbum(
    albumId: ID,
    input: AddAlbumItemsInput
  ): Promise<ChildMediaAlbum> {
    const hasFiles = Boolean(input.files && input.files.length > 0);
    if (hasFiles) {
      const res = await api.post<unknown>(
        `${ALBUMS_ENDPOINT}/${albumId}/items`,
        buildAlbumFormData(input)
      );
      return mapAlbum(extractSingle<BackendAlbum>(res, ["data", "album"]));
    }

    const res = await api.post<unknown>(`${ALBUMS_ENDPOINT}/${albumId}/items`, {
      items: input.externalItems ?? [],
    });
    return mapAlbum(extractSingle<BackendAlbum>(res, ["data", "album"]));
  },

  async removeAlbum(albumId: ID): Promise<void> {
    await api.delete(`${ALBUMS_ENDPOINT}/${albumId}`);
  },

  async removeItem(itemId: ID): Promise<void> {
    await api.delete(`${ENDPOINT}/${itemId}`);
  },

  async listClassrooms(): Promise<MediaClassroomSummary[]> {
    try {
      const res = await api.get<unknown>("/nursery/classrooms");
      return extractList<BackendClassroom>(res, ["data", "classrooms", "items"])
        .filter((c) => c.id != null)
        .map((c) => ({ id: String(c.id), name: c.name ?? `#${c.id}` }));
    } catch {
      return [];
    }
  },

  async listChildren(): Promise<MediaChildSummary[]> {
    try {
      const res = await api.get<unknown>("/nursery/children");
      return extractList<BackendChild>(res, ["data", "children", "items"])
        .map((c) => mapChild(c))
        .filter((c): c is MediaChildSummary => c !== null);
    } catch {
      return [];
    }
  },
};
