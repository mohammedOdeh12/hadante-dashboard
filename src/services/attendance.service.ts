import { api } from "@/lib/api/client";
import type {
  AttendanceChildSummary,
  AttendanceClassroomSummary,
  AttendanceFilters,
  AttendanceStatus,
  ChildAttendance,
  CreateAttendanceInput,
  ID,
  UpdateAttendanceInput,
} from "@/types";

// طابق هذا المسار مع المسجّل في src/index.ts
const ENDPOINT = "/nursery/child-attendances";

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

interface BackendAttendance {
  id: number | string;
  date?: string | Date | null;
  status?: AttendanceStatus;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  notes?: string | null;
  child?: BackendChild | null;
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

function normalizeDate(value?: string | Date | null): string {
  if (!value) return "";
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).trim().slice(0, 10);
}

function normalizeTime(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  const match = /^(\d{1,2}):(\d{2})/.exec(trimmed);
  if (!match) return trimmed.slice(0, 5);
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

function mapClassroom(raw?: BackendClassroom | null): AttendanceClassroomSummary | null {
  if (!raw || raw.id == null) return null;
  return {
    id: String(raw.id),
    name: raw.name ?? `#${raw.id}`,
  };
}

function mapChild(raw?: BackendChild | null): AttendanceChildSummary | null {
  if (!raw || raw.id == null) return null;
  const firstName = raw.firstName ?? "";
  const lastName = raw.lastName ?? "";
  const name =
    `${firstName} ${lastName}`.trim() || raw.name?.trim() || `#${raw.id}`;
  return {
    id: String(raw.id),
    firstName,
    lastName,
    name,
    classroom: mapClassroom(raw.classroom),
  };
}

function mapAttendance(raw: BackendAttendance): ChildAttendance {
  const child = mapChild(raw.child);
  const classroom = mapClassroom(raw.classroom) ?? child?.classroom ?? null;
  return {
    id: String(raw.id),
    date: normalizeDate(raw.date),
    status: raw.status ?? "present",
    checkInTime: normalizeTime(raw.checkInTime),
    checkOutTime: normalizeTime(raw.checkOutTime),
    notes: raw.notes ?? "",
    child,
    classroom,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export const attendanceService = {
  async list(filters: AttendanceFilters = {}): Promise<ChildAttendance[]> {

    const params = new URLSearchParams();
    if (filters.date) params.set("date", filters.date);
    if (filters.classroomId) params.set("classroomId", String(filters.classroomId));

    const qs = params.toString() ? `?${params.toString()}` : "";
    const res = await api.get<unknown>(`${ENDPOINT}${qs}`);

    return extractList<BackendAttendance>(res, ["data", "attendances", "items"]).map(
      mapAttendance
    );
  },

  async listClassrooms(): Promise<AttendanceClassroomSummary[]> {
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

  async listChildren(): Promise<AttendanceChildSummary[]> {
    try {
      const res = await api.get<unknown>("/nursery/children");
      return extractList<BackendChild>(res, ["data", "children", "items"])
        .map((c) => mapChild(c))
        .filter((c): c is AttendanceChildSummary => c !== null);
    } catch {
      return [];
    }
  },

  async getByChild(childId: ID): Promise<ChildAttendance[]> {
    const res = await api.get<unknown>(`${ENDPOINT}/child/${childId}`);
    return extractList<BackendAttendance>(res, ["data", "attendances", "items"]).map(
      mapAttendance
    );
  },

  async getById(id: ID): Promise<ChildAttendance> {
    const res = await api.get<unknown>(`${ENDPOINT}/${id}`);
    return mapAttendance(
      extractSingle<BackendAttendance>(res, ["data", "attendance", "record"])
    );
  },

  async create(input: CreateAttendanceInput): Promise<ChildAttendance> {
    const res = await api.post<unknown>(ENDPOINT, {
      childId: Number(input.childId),
      date: input.date,
      status: input.status ?? "present",
      checkInTime: input.checkInTime ?? null,
      checkOutTime: input.checkOutTime ?? null,
      notes: input.notes?.trim() || null,
    });
    return mapAttendance(
      extractSingle<BackendAttendance>(res, ["data", "attendance", "record"])
    );
  },

  async update(id: ID, input: UpdateAttendanceInput): Promise<ChildAttendance> {
    const payload: Record<string, unknown> = {};
    if (input.date !== undefined) payload.date = input.date;
    if (input.status !== undefined) payload.status = input.status;
    if (input.checkInTime !== undefined) payload.checkInTime = input.checkInTime;
    if (input.checkOutTime !== undefined) payload.checkOutTime = input.checkOutTime;
    if (input.notes !== undefined) payload.notes = input.notes?.trim() || null;

    const res = await api.put<unknown>(`${ENDPOINT}/${id}`, payload);
    return mapAttendance(
      extractSingle<BackendAttendance>(res, ["data", "attendance", "record"])
    );
  },

  async remove(id: ID): Promise<void> {
    await api.delete(`${ENDPOINT}/${id}`);
  },
};
