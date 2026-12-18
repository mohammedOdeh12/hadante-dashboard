import { api } from "@/lib/api/client";
import type {
  ClassProgram,
  ClassProgramActivity,
  CreateClassProgramActivityInput,
  CreateClassProgramInput,
  ID,
  ProgramClassroomSummary,
  ProgramDayKey,
  UpdateClassProgramActivityInput,
  UpdateClassProgramInput,
} from "@/types";

const PROGRAMS_ENDPOINT = "/nursery/class-programs";
const ACTIVITIES_ENDPOINT = "/nursery/class-program-activities";

interface BackendClassroom {
  id: number | string;
  name?: string;
}

interface BackendProgram {
  id: number | string;
  name?: string;
  description?: string | null;
  startDate?: string | Date | null;
  endDate?: string | Date | null;
  isActive?: boolean;
  classroom?: BackendClassroom | null;
  createdAt?: string;
  updatedAt?: string;
}

interface BackendActivity {
  id: number | string;
  name?: string;
  description?: string | null;
  dayOfWeek?: string | null;
  startTime?: string | null;
  endTime?: string | null;
  classProgram?: {
    id: number | string;
    name?: string;
    classroom?: BackendClassroom | null;
  } | null;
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

function normalizeTime(value?: string | null): string {
  if (!value) return "";
  const trimmed = String(value).trim();
  const match = /^(\d{1,2}):(\d{2})/.exec(trimmed);
  if (!match) return trimmed.slice(0, 5);
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

const DAY_ALIASES: Record<string, ProgramDayKey> = {
  sunday: "sunday",
  sun: "sunday",
  "الأحد": "sunday",
  "الاحد": "sunday",
  "أحد": "sunday",
  "احد": "sunday",
  monday: "monday",
  mon: "monday",
  "الإثنين": "monday",
  "الاثنين": "monday",
  "إثنين": "monday",
  "اثنين": "monday",
  tuesday: "tuesday",
  tue: "tuesday",
  "الثلاثاء": "tuesday",
  "ثلاثاء": "tuesday",
  wednesday: "wednesday",
  wed: "wednesday",
  "الأربعاء": "wednesday",
  "الاربعاء": "wednesday",
  "أربعاء": "wednesday",
  "اربعاء": "wednesday",
  thursday: "thursday",
  thu: "thursday",
  "الخميس": "thursday",
  "خميس": "thursday",
  friday: "friday",
  fri: "friday",
  "الجمعة": "friday",
  "جمعة": "friday",
  saturday: "saturday",
  sat: "saturday",
  "السبت": "saturday",
  "سبت": "saturday",
};

export function normalizeDayKey(raw?: string | null): ProgramDayKey {
  const cleaned = String(raw ?? "").trim().toLowerCase();
  return DAY_ALIASES[cleaned] ?? "sunday";
}

function mapClassroom(raw?: BackendClassroom | null): ProgramClassroomSummary | null {
  if (!raw || raw.id == null) return null;
  return {
    id: String(raw.id),
    name: raw.name ?? `#${raw.id}`,
  };
}

function mapProgram(raw: BackendProgram): ClassProgram {
  return {
    id: String(raw.id),
    name: raw.name ?? "",
    description: raw.description ?? "",
    startDate: normalizeDate(raw.startDate),
    endDate: normalizeDate(raw.endDate),
    isActive: raw.isActive !== undefined ? Boolean(raw.isActive) : true,
    classroom: mapClassroom(raw.classroom),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function mapActivity(raw: BackendActivity): ClassProgramActivity {
  const rawDay = String(raw.dayOfWeek ?? "").trim();
  return {
    id: String(raw.id),
    name: raw.name ?? "",
    description: raw.description ?? "",
    dayOfWeek: normalizeDayKey(rawDay),
    rawDayOfWeek: rawDay,
    startTime: normalizeTime(raw.startTime),
    endTime: normalizeTime(raw.endTime),
    classProgram:
      raw.classProgram && raw.classProgram.id != null
        ? {
            id: String(raw.classProgram.id),
            name: raw.classProgram.name ?? `#${raw.classProgram.id}`,
            classroom: mapClassroom(raw.classProgram.classroom),
          }
        : null,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export const programsService = {
  // ---------- Classrooms ----------
  async listClassrooms(): Promise<ProgramClassroomSummary[]> {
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

  // ---------- Programs ----------
  async listPrograms(classroomId?: ID): Promise<ClassProgram[]> {
    const url = classroomId
      ? `${PROGRAMS_ENDPOINT}/classroom/${classroomId}`
      : PROGRAMS_ENDPOINT;
    const res = await api.get<unknown>(url);
    return extractList<BackendProgram>(res, ["data", "programs", "items"]).map(mapProgram);
  },

  async getProgramById(id: ID): Promise<ClassProgram> {
    const res = await api.get<unknown>(`${PROGRAMS_ENDPOINT}/${id}`);
    return mapProgram(extractSingle<BackendProgram>(res, ["data", "program"]));
  },

  async createProgram(input: CreateClassProgramInput): Promise<ClassProgram> {
    const res = await api.post<unknown>(PROGRAMS_ENDPOINT, {
      name: input.name.trim(),
      description: input.description?.trim() || undefined,
      startDate: input.startDate,
      endDate: input.endDate,
      classroomId: Number(input.classroomId),
      isActive: input.isActive ?? true,
    });
    return mapProgram(extractSingle<BackendProgram>(res, ["data", "program"]));
  },

  async updateProgram(id: ID, input: UpdateClassProgramInput): Promise<ClassProgram> {
    const payload: Record<string, unknown> = {};
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.description !== undefined) payload.description = input.description.trim();
    if (input.startDate !== undefined) payload.startDate = input.startDate;
    if (input.endDate !== undefined) payload.endDate = input.endDate;
    if (input.classroomId !== undefined) payload.classroomId = Number(input.classroomId);
    if (input.isActive !== undefined) payload.isActive = input.isActive;

    const res = await api.put<unknown>(`${PROGRAMS_ENDPOINT}/${id}`, payload);
    return mapProgram(extractSingle<BackendProgram>(res, ["data", "program"]));
  },

  async deleteProgram(id: ID): Promise<void> {
    await api.delete(`${PROGRAMS_ENDPOINT}/${id}`);
  },

  // ---------- Activities ----------
  async listActivities(programId?: ID): Promise<ClassProgramActivity[]> {
    const url = programId
      ? `${ACTIVITIES_ENDPOINT}/program/${programId}`
      : ACTIVITIES_ENDPOINT;
    const res = await api.get<unknown>(url);
    return extractList<BackendActivity>(res, ["data", "activities", "items"]).map(mapActivity);
  },

  async createActivity(input: CreateClassProgramActivityInput): Promise<ClassProgramActivity> {
    const res = await api.post<unknown>(ACTIVITIES_ENDPOINT, {
      name: input.name.trim(),
      description: input.description?.trim() || undefined,
      dayOfWeek: input.dayOfWeek,
      startTime: input.startTime,
      endTime: input.endTime,
      classProgramId: Number(input.classProgramId),
    });
    return mapActivity(extractSingle<BackendActivity>(res, ["data", "activity"]));
  },

  async updateActivity(
    id: ID,
    input: UpdateClassProgramActivityInput
  ): Promise<ClassProgramActivity> {
    const payload: Record<string, unknown> = {};
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.description !== undefined) payload.description = input.description.trim();
    if (input.dayOfWeek !== undefined) payload.dayOfWeek = input.dayOfWeek;
    if (input.startTime !== undefined) payload.startTime = input.startTime;
    if (input.endTime !== undefined) payload.endTime = input.endTime;
    if (input.classProgramId !== undefined) payload.classProgramId = Number(input.classProgramId);

    const res = await api.put<unknown>(`${ACTIVITIES_ENDPOINT}/${id}`, payload);
    return mapActivity(extractSingle<BackendActivity>(res, ["data", "activity"]));
  },

  async deleteActivity(id: ID): Promise<void> {
    await api.delete(`${ACTIVITIES_ENDPOINT}/${id}`);
  },
};
