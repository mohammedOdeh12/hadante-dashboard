import { api } from "@/lib/api/client";
import type {
  Classroom,
  ClassroomChildSummary,
  ClassroomFilters,
  ClassroomInput,
  ClassroomTeacher,
  ID,
} from "@/types";

interface BackendUser {
  id: number | string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  name?: string;
  email?: string;
  phone?: string;
}

interface BackendClassTeacher {
  id?: number | string;
  teacher?: BackendUser | null;
}

interface BackendClassroomChild {
  id: number | string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string | Date | null;
  status?: string;
  parent?: {
    firstName?: string;
    lastName?: string;
    name?: string;
    phone?: string;
  } | null;
}

interface BackendClassroom {
  id: number | string;
  name?: string;
  capacity?: number | null;
  minAge?: number | null;
  maxAge?: number | null;
  children?: BackendClassroomChild[];
  classTeachers?: BackendClassTeacher[];
  createdAt?: string;
  updatedAt?: string;
}

function extractList(payload: unknown): BackendClassroom[] {
  if (Array.isArray(payload)) return payload as BackendClassroom[];
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of ["data", "classrooms", "groups", "items", "results"]) {
      if (Array.isArray(obj[key])) {
        return obj[key] as BackendClassroom[];
      }
    }
  }
  return [];
}

function extractSingle(payload: unknown): BackendClassroom {
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (obj.data && typeof obj.data === "object") return obj.data as BackendClassroom;
    if (obj.classroom && typeof obj.classroom === "object") return obj.classroom as BackendClassroom;
  }
  return payload as BackendClassroom;
}

function formatUserName(user: BackendUser): string {
  const combined = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
  return combined || user.fullName || user.name || user.email || `#${user.id}`;
}

function mapTeacher(raw?: BackendUser | null): ClassroomTeacher | null {
  if (!raw || raw.id == null) return null;
  return {
    id: String(raw.id),
    name: formatUserName(raw),
    email: raw.email,
    phone: raw.phone,
  };
}

function mapChildSummary(raw: BackendClassroomChild): ClassroomChildSummary {
  const parentName = raw.parent
    ? `${raw.parent.firstName ?? ""} ${raw.parent.lastName ?? ""}`.trim() ||
      raw.parent.name ||
      ""
    : "";

  return {
    id: String(raw.id),
    firstName: raw.firstName ?? "",
    lastName: raw.lastName ?? "",
    dateOfBirth: raw.dateOfBirth ? String(raw.dateOfBirth).slice(0, 10) : undefined,
    status: raw.status,
    parentName: parentName || undefined,
    parentPhone: raw.parent?.phone || undefined,
  };
}

function mapClassroom(raw: BackendClassroom): Classroom {
  const teachers = Array.isArray(raw.classTeachers)
    ? raw.classTeachers
        .map((ct) => mapTeacher(ct.teacher))
        .filter((t): t is ClassroomTeacher => t !== null)
    : [];

  const children = Array.isArray(raw.children) ? raw.children.map(mapChildSummary) : undefined;

  return {
    id: String(raw.id),
    name: raw.name ?? "",
    capacity: raw.capacity ?? null,
    minAge: raw.minAge ?? null,
    maxAge: raw.maxAge ?? null,
    childrenCount: Array.isArray(raw.children) ? raw.children.length : 0,
    children,
    teacher: teachers[0] ?? null,
    teachers,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function matchesSearch(classroom: Classroom, search?: string): boolean {
  const q = search?.trim().toLowerCase();
  if (!q) return true;
  const haystack = `${classroom.name} ${classroom.teacher?.name ?? ""}`.toLowerCase();
  return haystack.includes(q);
}

export const groupsService = {
  async list(filters: ClassroomFilters = {}): Promise<Classroom[]> {

    const res = await api.get<unknown>("/nursery/classrooms");
    return extractList(res)
      .map(mapClassroom)
      .filter((c) => matchesSearch(c, filters.search));
  },

  async getById(id: ID): Promise<Classroom> {

    const res = await api.get<unknown>(`/nursery/classrooms/${id}`);
    return mapClassroom(extractSingle(res));
  },

  async create(input: ClassroomInput): Promise<Classroom> {
    const res = await api.post<unknown>("/nursery/classrooms", {
      name: input.name.trim(),
      capacity: input.capacity != null ? Number(input.capacity) : undefined,
      minAge: input.minAge != null ? Number(input.minAge) : undefined,
      maxAge: input.maxAge != null ? Number(input.maxAge) : undefined,
      teacherId: input.teacherId ? Number(input.teacherId) : null,
    });
    return mapClassroom(extractSingle(res));
  },

  async update(id: ID, input: Partial<ClassroomInput>): Promise<Classroom> {
    const payload: Record<string, unknown> = {};
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.capacity !== undefined) {
      payload.capacity = input.capacity != null ? Number(input.capacity) : null;
    }
    if (input.minAge !== undefined) {
      payload.minAge = input.minAge != null ? Number(input.minAge) : null;
    }
    if (input.maxAge !== undefined) {
      payload.maxAge = input.maxAge != null ? Number(input.maxAge) : null;
    }
    if (input.teacherId !== undefined) {
      payload.teacherId = input.teacherId ? Number(input.teacherId) : null;
    }

    const res = await api.put<unknown>(`/nursery/classrooms/${id}`, payload);
    return mapClassroom(extractSingle(res));
  },

  async remove(id: ID): Promise<void> {
    await api.delete(`/nursery/classrooms/${id}`);
  },
};

export const classroomsService = groupsService;
