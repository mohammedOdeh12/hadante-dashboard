import { api } from "@/lib/api/client";
import type {
  CreateNotificationInput,
  ID,
  NotificationChildSummary,
  NotificationFilters,
  NotificationParentSummary,
  NotificationRecipientType,
  NotificationType,
  NurseryNotification,
  UpdateNotificationInput,
} from "@/types";

const ENDPOINT = "/nursery/notifications";

interface BackendParent {
  id: number | string;
  firstName?: string;
  lastName?: string;
  name?: string;
  phone?: string;
  email?: string | null;
}

interface BackendChild {
  id: number | string;
  firstName?: string;
  lastName?: string;
  name?: string;
}

interface BackendNotification {
  id: number | string;
  title?: string | null;
  body?: string | null;
  type?: NotificationType;
  recipientType?: NotificationRecipientType;
  isRead?: boolean;
  readAt?: string | Date | null;
  metadata?: Record<string, unknown> | null;
  parent?: BackendParent | null;
  child?: BackendChild | null;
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

function buildPersonName(
  firstName?: string,
  lastName?: string,
  fallbackName?: string,
  id?: number | string
): string {
  return (
    `${firstName ?? ""} ${lastName ?? ""}`.trim() ||
    fallbackName?.trim() ||
    (id != null ? `#${id}` : "—")
  );
}

function mapNotification(raw: BackendNotification): NurseryNotification {
  const parent: NotificationParentSummary | null =
    raw.parent && raw.parent.id != null
      ? {
          id: String(raw.parent.id),
          firstName: raw.parent.firstName ?? "",
          lastName: raw.parent.lastName ?? "",
          name: buildPersonName(
            raw.parent.firstName,
            raw.parent.lastName,
            raw.parent.name,
            raw.parent.id
          ),
          phone: raw.parent.phone ?? "",
          email: raw.parent.email ?? null,
        }
      : null;

  const child: NotificationChildSummary | null =
    raw.child && raw.child.id != null
      ? {
          id: String(raw.child.id),
          firstName: raw.child.firstName ?? "",
          lastName: raw.child.lastName ?? "",
          name: buildPersonName(
            raw.child.firstName,
            raw.child.lastName,
            raw.child.name,
            raw.child.id
          ),
        }
      : null;

  const metadata =
    raw.metadata && typeof raw.metadata === "object" && !Array.isArray(raw.metadata)
      ? raw.metadata
      : null;

  return {
    id: String(raw.id),
    title: raw.title ?? "",
    body: raw.body ?? "",
    type: raw.type ?? "general",
    recipientType: raw.recipientType ?? "all_parents",
    isRead: Boolean(raw.isRead),
    readAt: raw.readAt ? String(raw.readAt) : null,
    metadata,
    parent,
    child,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function matchesSearch(notification: NurseryNotification, search?: string): boolean {
  const q = search?.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    notification.title,
    notification.body,
    notification.parent?.name ?? "",
    notification.parent?.phone ?? "",
    notification.child?.name ?? "",
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

export const notificationsService = {
  async list(filters: NotificationFilters = {}): Promise<NurseryNotification[]> {

    const params = new URLSearchParams();
    if (filters.recipientType) params.set("recipientType", filters.recipientType);
    if (filters.type) params.set("type", filters.type);
    if (filters.isRead !== undefined) params.set("isRead", String(filters.isRead));
    if (filters.parentId) params.set("parentId", String(filters.parentId));
    if (filters.childId) params.set("childId", String(filters.childId));

    const qs = params.toString() ? `?${params.toString()}` : "";
    const res = await api.get<unknown>(`${ENDPOINT}${qs}`);

    return extractList<BackendNotification>(res, ["data", "notifications", "items", "results"])
      .map(mapNotification)
      .filter((n) => matchesSearch(n, filters.search));
  },

  async listParents(): Promise<NotificationParentSummary[]> {
    try {
      const res = await api.get<unknown>("/nursery/parents");
      return extractList<BackendParent>(res, ["data", "parents", "items"])
        .filter((p) => p.id != null)
        .map((p) => ({
          id: String(p.id),
          firstName: p.firstName ?? "",
          lastName: p.lastName ?? "",
          name: buildPersonName(p.firstName, p.lastName, p.name, p.id),
          phone: p.phone ?? "",
          email: p.email ?? null,
        }));
    } catch {
      return [];
    }
  },

  async listChildren(): Promise<NotificationChildSummary[]> {
    try {
      const res = await api.get<unknown>("/nursery/children");
      return extractList<BackendChild>(res, ["data", "children", "items"])
        .filter((c) => c.id != null)
        .map((c) => ({
          id: String(c.id),
          firstName: c.firstName ?? "",
          lastName: c.lastName ?? "",
          name: buildPersonName(c.firstName, c.lastName, c.name, c.id),
        }));
    } catch {
      return [];
    }
  },

  async getById(id: ID): Promise<NurseryNotification> {
    const res = await api.get<unknown>(`${ENDPOINT}/${id}`);
    return mapNotification(extractSingle<BackendNotification>(res, ["data", "notification"]));
  },

  async getByParent(parentId: ID): Promise<NurseryNotification[]> {
    const res = await api.get<unknown>(`${ENDPOINT}/parent/${parentId}`);
    return extractList<BackendNotification>(res, ["data", "notifications", "items"]).map(
      mapNotification
    );
  },

  async getByChild(childId: ID): Promise<NurseryNotification[]> {
    const res = await api.get<unknown>(`${ENDPOINT}/child/${childId}`);
    return extractList<BackendNotification>(res, ["data", "notifications", "items"]).map(
      mapNotification
    );
  },

  async create(input: CreateNotificationInput): Promise<NurseryNotification> {
    const payload: Record<string, unknown> = {
      title: input.title.trim(),
      body: input.body.trim(),
      type: input.type ?? "general",
      recipientType: input.recipientType,
    };

    if (input.recipientType === "parent" && input.parentId) {
      payload.parentId = Number(input.parentId);
    }
    if (input.recipientType === "child" && input.childId) {
      payload.childId = Number(input.childId);
    }
    if (input.metadata !== undefined) {
      payload.metadata = input.metadata;
    }

    const res = await api.post<unknown>(ENDPOINT, payload);
    return mapNotification(extractSingle<BackendNotification>(res, ["data", "notification"]));
  },

  async update(id: ID, input: UpdateNotificationInput): Promise<NurseryNotification> {
    const payload: Record<string, unknown> = {};
    if (input.title !== undefined) payload.title = input.title.trim();
    if (input.body !== undefined) payload.body = input.body.trim();
    if (input.type !== undefined) payload.type = input.type;
    if (input.isRead !== undefined) payload.isRead = input.isRead;
    if (input.metadata !== undefined) payload.metadata = input.metadata;

    const res = await api.put<unknown>(`${ENDPOINT}/${id}`, payload);
    return mapNotification(extractSingle<BackendNotification>(res, ["data", "notification"]));
  },

  async markAsRead(id: ID): Promise<NurseryNotification> {
    const res = await api.patch<unknown>(`${ENDPOINT}/${id}/read`, {});
    return mapNotification(extractSingle<BackendNotification>(res, ["data", "notification"]));
  },

  async markAllParentAsRead(parentId: ID): Promise<void> {
    await api.patch(`${ENDPOINT}/parent/${parentId}/read-all`, {});
  },

  async remove(id: ID): Promise<void> {
    await api.delete(`${ENDPOINT}/${id}`);
  },
};
