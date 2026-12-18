import { api } from "@/lib/api/client";
import type { Child, ChildFilters, ChildInput, ChildStatus, ID } from "@/types";

interface BackendParent {
  id: number | string;
  firstName?: string;
  lastName?: string;
  name?: string;
  phone?: string;
}

interface BackendClassroom {
  id: number | string;
  name?: string;
}

interface BackendChild {
  id: number | string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string | Date | null;
  gender?: string | null;
  photoUrl?: string | null;
  status?: ChildStatus;
  parent?: BackendParent | null;
  classroom?: BackendClassroom | null;
  createdAt?: string;
  updatedAt?: string;
}

function extractList(payload: unknown): BackendChild[] {
  if (Array.isArray(payload)) return payload as BackendChild[];
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of ["data", "children", "items", "results"]) {
      if (Array.isArray(obj[key])) {
        return obj[key] as BackendChild[];
      }
    }
  }
  return [];
}

function extractSingle(payload: unknown): BackendChild {
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (obj.data && typeof obj.data === "object") return obj.data as BackendChild;
    if (obj.child && typeof obj.child === "object") return obj.child as BackendChild;
  }
  return payload as BackendChild;
}

function mapChild(raw: BackendChild): Child {
  const parentName = raw.parent
    ? `${raw.parent.firstName ?? ""} ${raw.parent.lastName ?? ""}`.trim() ||
      raw.parent.name ||
      "—"
    : "—";

  return {
    id: String(raw.id),
    firstName: raw.firstName ?? "",
    lastName: raw.lastName ?? "",
    dateOfBirth: raw.dateOfBirth ? String(raw.dateOfBirth).slice(0, 10) : "",
    gender: raw.gender ?? null,
    photoUrl: raw.photoUrl ?? null,
    status: raw.status ?? "active",
    group: raw.classroom
      ? {
          id: String(raw.classroom.id),
          name: raw.classroom.name ?? "",
        }
      : null,
    parent: {
      id: raw.parent?.id != null ? String(raw.parent.id) : "",
      name: parentName,
      phone: raw.parent?.phone ?? "",
    },
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function matchesFilters(child: Child, filters: ChildFilters) {
  const search = filters.search?.trim().toLowerCase();
  if (search) {
    const text = `${child.firstName} ${child.lastName} ${child.parent.name} ${child.parent.phone}`.toLowerCase();
    if (!text.includes(search)) return false;
  }
  if (filters.groupId && child.group?.id !== String(filters.groupId)) return false;
  if (filters.status && child.status !== filters.status) return false;
  return true;
}

export const childrenService = {
  async list(filters: ChildFilters = {}): Promise<Child[]> {
    const res = await api.get<unknown>("/nursery/children");
    return extractList(res)
      .map(mapChild)
      .filter((c) => matchesFilters(c, filters));
  },

  async getById(id: ID): Promise<Child> {
    const res = await api.get<unknown>(`/nursery/children/${id}`);
    return mapChild(extractSingle(res));
  },

  async create(input: ChildInput): Promise<Child> {

    const rawClassroomId = input.classroomId ?? input.groupId;
    const res = await api.post<unknown>("/nursery/children", {
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      dateOfBirth: input.dateOfBirth ? input.dateOfBirth : undefined,
      gender: input.gender || undefined,
      status: input.status || "active",
      parentId: Number(input.parentId),
      classroomId: rawClassroomId ? Number(rawClassroomId) : undefined,
    });

    return mapChild(extractSingle(res));
  },

  async update(id: ID, input: Partial<ChildInput>): Promise<Child> {

    const rawClassroomId =
      input.classroomId !== undefined ? input.classroomId : input.groupId;

    const payload: Record<string, unknown> = {};
    if (input.firstName !== undefined) payload.firstName = input.firstName.trim();
    if (input.lastName !== undefined) payload.lastName = input.lastName.trim();
    if (input.dateOfBirth !== undefined) {
      payload.dateOfBirth = input.dateOfBirth ? input.dateOfBirth : null;
    }
    if (input.gender !== undefined) {
      payload.gender = input.gender || null;
    }
    if (input.status !== undefined) {
      payload.status = input.status;
    }
    if (input.parentId !== undefined) {
      payload.parentId = Number(input.parentId);
    }
    if (rawClassroomId !== undefined) {
      payload.classroomId = rawClassroomId ? Number(rawClassroomId) : null;
    }

    const res = await api.put<unknown>(`/nursery/children/${id}`, payload);
    return mapChild(extractSingle(res));
  },

  async remove(id: ID): Promise<void> {
    await api.delete(`/nursery/children/${id}`);
  },
};