import { api } from "@/lib/api/client";
import type {
  ChildWeeklyObservation,
  CreateWeeklyObservationInput,
  ID,
  UpdateWeeklyObservationInput,
  WeeklyObservationChildSummary,
  WeeklyObservationClassroomSummary,
  WeeklyObservationFilters,
  WeeklyObservationOptions,
} from "@/types";

// طابق هذا المسار مع المسجّل في src/index.ts
const ENDPOINT = "/nursery/child-weekly-observations";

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

interface BackendObservation {
  id: number | string;
  weekStartDate?: string | Date | null;
  weekEndDate?: string | Date | null;
  socialSkills?: string | null;
  cognitiveSkills?: string | null;
  motorSkills?: string | null;
  languageSkills?: string | null;
  generalNotes?: string | null;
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

function mapClassroom(
  raw?: BackendClassroom | null
): WeeklyObservationClassroomSummary | null {
  if (!raw || raw.id == null) return null;
  return {
    id: String(raw.id),
    name: raw.name ?? `#${raw.id}`,
  };
}

function mapChild(raw?: BackendChild | null): WeeklyObservationChildSummary {
  if (!raw || raw.id == null) {
    return {
      id: "",
      firstName: "",
      lastName: "",
      name: "—",
      classroom: null,
    };
  }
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

function mapObservation(raw: BackendObservation): ChildWeeklyObservation {
  return {
    id: String(raw.id),
    weekStartDate: normalizeDate(raw.weekStartDate),
    weekEndDate: normalizeDate(raw.weekEndDate),
    socialSkills: raw.socialSkills ?? null,
    cognitiveSkills: raw.cognitiveSkills ?? null,
    motorSkills: raw.motorSkills ?? null,
    languageSkills: raw.languageSkills ?? null,
    generalNotes: raw.generalNotes ?? "",
    child: mapChild(raw.child),
    classroom: mapClassroom(raw.classroom),
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function toStringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

export const weeklyObservationService = {
  async getOptions(): Promise<WeeklyObservationOptions> {

    const res = await api.get<unknown>(`${ENDPOINT}/options`);
    const raw = extractSingle<Record<string, unknown>>(res, ["data", "options"]);
    return {
      socialSkills: toStringArray(raw?.socialSkills),
      cognitiveSkills: toStringArray(raw?.cognitiveSkills),
      motorSkills: toStringArray(raw?.motorSkills),
      languageSkills: toStringArray(raw?.languageSkills),
    };
  },

  async list(
    filters: WeeklyObservationFilters = {}
  ): Promise<ChildWeeklyObservation[]> {

    const params = new URLSearchParams();
    if (filters.weekStartDate) params.set("weekStartDate", filters.weekStartDate);
    if (filters.classroomId) params.set("classroomId", String(filters.classroomId));
    if (filters.childId) params.set("childId", String(filters.childId));

    const qs = params.toString() ? `?${params.toString()}` : "";
    const res = await api.get<unknown>(`${ENDPOINT}${qs}`);
    return extractList<BackendObservation>(res, ["data", "observations", "items"]).map(
      mapObservation
    );
  },

  async getByChild(childId: ID): Promise<ChildWeeklyObservation[]> {
    const res = await api.get<unknown>(`${ENDPOINT}/child/${childId}`);
    return extractList<BackendObservation>(res, ["data", "observations", "items"]).map(
      mapObservation
    );
  },

  async getById(id: ID): Promise<ChildWeeklyObservation> {
    const res = await api.get<unknown>(`${ENDPOINT}/${id}`);
    return mapObservation(
      extractSingle<BackendObservation>(res, ["data", "observation", "record"])
    );
  },

  async create(input: CreateWeeklyObservationInput): Promise<ChildWeeklyObservation> {
    const res = await api.post<unknown>(ENDPOINT, {
      childId: Number(input.childId),
      weekStartDate: input.weekStartDate,
      weekEndDate: input.weekEndDate,
      socialSkills: input.socialSkills?.trim() || null,
      cognitiveSkills: input.cognitiveSkills?.trim() || null,
      motorSkills: input.motorSkills?.trim() || null,
      languageSkills: input.languageSkills?.trim() || null,
      generalNotes: input.generalNotes?.trim() || null,
    });
    return mapObservation(
      extractSingle<BackendObservation>(res, ["data", "observation", "record"])
    );
  },

  async update(
    id: ID,
    input: UpdateWeeklyObservationInput
  ): Promise<ChildWeeklyObservation> {
    const payload: Record<string, unknown> = {};
    if (input.weekStartDate !== undefined) payload.weekStartDate = input.weekStartDate;
    if (input.weekEndDate !== undefined) payload.weekEndDate = input.weekEndDate;
    if (input.socialSkills !== undefined) {
      payload.socialSkills = input.socialSkills?.trim() || null;
    }
    if (input.cognitiveSkills !== undefined) {
      payload.cognitiveSkills = input.cognitiveSkills?.trim() || null;
    }
    if (input.motorSkills !== undefined) {
      payload.motorSkills = input.motorSkills?.trim() || null;
    }
    if (input.languageSkills !== undefined) {
      payload.languageSkills = input.languageSkills?.trim() || null;
    }
    if (input.generalNotes !== undefined) {
      payload.generalNotes = input.generalNotes?.trim() || null;
    }

    const res = await api.put<unknown>(`${ENDPOINT}/${id}`, payload);
    return mapObservation(
      extractSingle<BackendObservation>(res, ["data", "observation", "record"])
    );
  },

  async remove(id: ID): Promise<void> {
    await api.delete(`${ENDPOINT}/${id}`);
  },

  async listClassrooms(): Promise<WeeklyObservationClassroomSummary[]> {
    try {
      const res = await api.get<unknown>("/nursery/classrooms");
      return extractList<BackendClassroom>(res, ["data", "classrooms", "items"])
        .filter((c) => c.id != null)
        .map((c) => ({ id: String(c.id), name: c.name ?? `#${c.id}` }));
    } catch {
      return [];
    }
  },

  async listChildren(): Promise<WeeklyObservationChildSummary[]> {
    try {
      const res = await api.get<unknown>("/nursery/children");
      return extractList<BackendChild>(res, ["data", "children", "items"])
        .map((c) => mapChild(c))
        .filter((c) => Boolean(c.id));
    } catch {
      return [];
    }
  },
};
