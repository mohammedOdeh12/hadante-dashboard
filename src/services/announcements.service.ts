import { api } from "@/lib/api/client";
import type {
  Announcement,
  AnnouncementClassroomSummary,
  AnnouncementFilters,
  AnnouncementType,
  CreateAnnouncementInput,
  ID,
  UpdateAnnouncementInput,
} from "@/types";

const ENDPOINT = "/nursery/announcements";

interface BackendClassroom {
  id: number | string;
  name?: string;
}

interface BackendAnnouncement {
  id: number | string;
  title?: string | null;
  content?: string | null;
  type?: AnnouncementType;
  isPinned?: boolean;
  classroom?: BackendClassroom | null;
  createdAt?: string;
  updatedAt?: string;
}

function extractList<T>(payload: unknown, keys: string[]): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of keys) {
      if (Array.isArray(obj[key])) {
        return obj[key] as T[];
      }
    }
  }
  return [];
}

function extractSingle<T>(payload: unknown, keys: string[]): T {
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of keys) {
      if (obj[key] && typeof obj[key] === "object") {
        return obj[key] as T;
      }
    }
  }
  return payload as T;
}

function mapAnnouncement(raw: BackendAnnouncement): Announcement {
  return {
    id: String(raw.id),
    title: raw.title ?? "",
    content: raw.content ?? "",
    type: raw.type ?? "general",
    isPinned: Boolean(raw.isPinned),
    classroom:
      raw.classroom && raw.classroom.id != null
        ? {
            id: String(raw.classroom.id),
            name: raw.classroom.name ?? `#${raw.classroom.id}`,
          }
        : null,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function matchesSearch(item: Announcement, search?: string): boolean {
  const q = search?.trim().toLowerCase();
  if (!q) return true;
  const haystack = [item.title, item.content, item.classroom?.name ?? ""]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

export const announcementsService = {
  async list(filters: AnnouncementFilters = {}): Promise<Announcement[]> {

    const params = new URLSearchParams();
    if (filters.type) params.set("type", filters.type);
    if (!filters.globalOnly && filters.classroomId) {
      params.set("classroomId", String(filters.classroomId));
    }

    const qs = params.toString() ? `?${params.toString()}` : "";
    const res = await api.get<unknown>(`${ENDPOINT}${qs}`);

    return extractList<BackendAnnouncement>(res, ["data", "announcements", "items"])
      .map(mapAnnouncement)
      .filter((a) => {
        if (filters.globalOnly && a.classroom !== null) return false;
        if (filters.pinnedOnly && !a.isPinned) return false;
        return matchesSearch(a, filters.search);
      });
  },

  async listClassrooms(): Promise<AnnouncementClassroomSummary[]> {
    try {
      const res = await api.get<unknown>("/nursery/classrooms");
      return extractList<BackendClassroom>(res, ["data", "classrooms", "items"])
        .filter((c) => c.id != null)
        .map((c) => ({
          id: String(c.id),
          name: c.name ?? `#${c.id}`,
        }));
    } catch {
      return [];
    }
  },

  async getById(id: ID): Promise<Announcement> {
    const res = await api.get<unknown>(`${ENDPOINT}/${id}`);
    return mapAnnouncement(
      extractSingle<BackendAnnouncement>(res, ["data", "announcement"])
    );
  },

  async create(input: CreateAnnouncementInput): Promise<Announcement> {
    const res = await api.post<unknown>(ENDPOINT, {
      title: input.title.trim(),
      content: input.content.trim(),
      type: input.type ?? "general",
      isPinned: Boolean(input.isPinned),
      classroomId: input.classroomId ? Number(input.classroomId) : null,
    });
    return mapAnnouncement(
      extractSingle<BackendAnnouncement>(res, ["data", "announcement"])
    );
  },

  async update(id: ID, input: UpdateAnnouncementInput): Promise<Announcement> {
    const payload: Record<string, unknown> = {};
    if (input.title !== undefined) payload.title = input.title.trim();
    if (input.content !== undefined) payload.content = input.content.trim();
    if (input.type !== undefined) payload.type = input.type;
    if (input.isPinned !== undefined) payload.isPinned = input.isPinned;
    if (input.classroomId !== undefined) {
      payload.classroomId = input.classroomId ? Number(input.classroomId) : null;
    }

    const res = await api.put<unknown>(`${ENDPOINT}/${id}`, payload);
    return mapAnnouncement(
      extractSingle<BackendAnnouncement>(res, ["data", "announcement"])
    );
  },

  async remove(id: ID): Promise<void> {
    await api.delete(`${ENDPOINT}/${id}`);
  },
};
