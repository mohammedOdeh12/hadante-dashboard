import { api } from "@/lib/api/client";
import type {
  AiFollowUpLevel,
  AiLikelihood,
  AiPatternPrediction,
  ChildDailyReport,
  ChildDailyReportFilters,
  ChildDailyReportMeals,
  ChildMood,
  ChildReportAiInsights,
  CreateChildDailyReportInput,
  DailyReportClassroomSummary,
  ID,
  UpdateChildDailyReportInput,
} from "@/types";

const CANDIDATE_ENDPOINTS = [
  "/nursery/daily-reports",
  "/nursery/child-daily-reports",
  "/nursery/reports",
];
let resolvedEndpoint = CANDIDATE_ENDPOINTS[0];

interface BackendChild {
  id: number | string;
  firstName?: string;
  lastName?: string;
  name?: string;
}

interface BackendClassroom {
  id: number | string;
  name?: string;
}

interface BackendDailyReport {
  id: number | string;
  date?: string | Date | null;
  mood?: ChildMood;
  meals?: Record<string, unknown> | null;
  napStartTime?: string | null;
  napEndTime?: string | null;
  diaperChanges?: number | string | null;
  activities?: string | null;
  notes?: string | null;
  suppliesNeeded?: string | null;
  aiSummary?: string | null;
  aiInsights?: unknown;
  isAiApproved?: boolean;
  aiGeneratedAt?: string | Date | null;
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

function normalizeTime(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = String(value).trim();
  if (!trimmed) return null;
  return trimmed.slice(0, 5);
}

function normalizeMeals(raw?: Record<string, unknown> | null): ChildDailyReportMeals | null {
  if (!raw || typeof raw !== "object") return null;
  const normalized: ChildDailyReportMeals = {};
  for (const [key, val] of Object.entries(raw)) {
    if (val != null && String(val).trim() !== "") {
      normalized[key] = String(val).trim();
    }
  }
  return Object.keys(normalized).length > 0 ? normalized : null;
}

function normalizeAiInsights(raw?: unknown): ChildReportAiInsights | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;

  const followUpLevel: AiFollowUpLevel =
    obj.followUpLevel === "watch" || obj.followUpLevel === "attention"
      ? obj.followUpLevel
      : "normal";

  const rawPatterns = Array.isArray(obj.patternsAndPredictions)
    ? obj.patternsAndPredictions
    : [];

  const patternsAndPredictions = rawPatterns
    .map((item): AiPatternPrediction | null => {
      if (!item || typeof item !== "object") return null;
      const p = item as Record<string, unknown>;
      const observation = String(p.observation ?? "").trim();
      if (!observation) return null;
      const likelihood: AiLikelihood =
        p.likelihood === "high" || p.likelihood === "medium" ? p.likelihood : "low";
      return {
        observation,
        likelihood,
        basis: String(p.basis ?? "").trim(),
      };
    })
    .filter((p): p is AiPatternPrediction => p !== null);

  return {
    followUpLevel,
    confidenceNote: String(obj.confidenceNote ?? "").trim(),
    highlights: Array.isArray(obj.highlights)
      ? obj.highlights.map((h) => String(h ?? "").trim()).filter(Boolean)
      : [],
    patternsAndPredictions,
    homeRecommendations: Array.isArray(obj.homeRecommendations)
      ? obj.homeRecommendations.map((r) => String(r ?? "").trim()).filter(Boolean)
      : [],
  };
}

function mapReport(raw: BackendDailyReport): ChildDailyReport {
  const firstName = raw.child?.firstName ?? "";
  const lastName = raw.child?.lastName ?? "";
  const childName =
    `${firstName} ${lastName}`.trim() ||
    raw.child?.name ||
    (raw.child?.id != null ? `#${raw.child.id}` : "—");

  const parsedDiapers = Number(raw.diaperChanges ?? 0);

  return {
    id: String(raw.id),
    date: raw.date ? String(raw.date).slice(0, 10) : "",
    mood: raw.mood ?? "happy",
    meals: normalizeMeals(raw.meals),
    napStartTime: normalizeTime(raw.napStartTime),
    napEndTime: normalizeTime(raw.napEndTime),
    diaperChanges: Number.isFinite(parsedDiapers) ? Math.max(0, parsedDiapers) : 0,
    activities: raw.activities ?? "",
    notes: raw.notes ?? "",
    suppliesNeeded: raw.suppliesNeeded ?? "",
    aiSummary: raw.aiSummary ?? null,
    aiInsights: normalizeAiInsights(raw.aiInsights),
    isAiApproved: Boolean(raw.isAiApproved),
    aiGeneratedAt: raw.aiGeneratedAt ? String(raw.aiGeneratedAt) : null,
    child: {
      id: raw.child?.id != null ? String(raw.child.id) : "",
      firstName,
      lastName,
      name: childName,
    },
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

function matchesSearch(report: ChildDailyReport, search?: string): boolean {
  const q = search?.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    report.child.name,
    report.classroom?.name ?? "",
    report.activities,
    report.notes,
    report.suppliesNeeded,
  ]
    .join(" ")
    .toLowerCase();
  return haystack.includes(q);
}

async function getFromAvailableEndpoint(queryString: string): Promise<unknown> {
  const ordered = [
    resolvedEndpoint,
    ...CANDIDATE_ENDPOINTS.filter((ep) => ep !== resolvedEndpoint),
  ];

  let lastError: unknown;
  for (const base of ordered) {
    try {
      const res = await api.get<unknown>(`${base}${queryString}`);
      resolvedEndpoint = base;
      return res;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

export const dailyReportsService = {
  async list(filters: ChildDailyReportFilters = {}): Promise<ChildDailyReport[]> {

    const params = new URLSearchParams();
    if (filters.date) params.set("date", filters.date);
    if (filters.classroomId) params.set("classroomId", String(filters.classroomId));
    const qs = params.toString() ? `?${params.toString()}` : "";

    const res = await getFromAvailableEndpoint(qs);
    return extractList<BackendDailyReport>(res, ["data", "reports", "items", "results"])
      .map(mapReport)
      .filter((r) => matchesSearch(r, filters.search));
  },

  async listClassrooms(): Promise<DailyReportClassroomSummary[]> {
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

  async getByChild(childId: ID): Promise<ChildDailyReport[]> {
    const res = await api.get<unknown>(`${resolvedEndpoint}/child/${childId}`);
    return extractList<BackendDailyReport>(res, ["data", "reports", "items"]).map(mapReport);
  },

  async getById(id: ID): Promise<ChildDailyReport> {
    const res = await api.get<unknown>(`${resolvedEndpoint}/${id}`);
    return mapReport(extractSingle<BackendDailyReport>(res, ["data", "report"]));
  },

  async create(input: CreateChildDailyReportInput): Promise<ChildDailyReport> {
    const res = await api.post<unknown>(resolvedEndpoint, {
      childId: Number(input.childId),
      date: input.date,
      mood: input.mood || "happy",
      meals: input.meals && Object.keys(input.meals).length > 0 ? input.meals : undefined,
      napStartTime: input.napStartTime?.trim() || undefined,
      napEndTime: input.napEndTime?.trim() || undefined,
      diaperChanges: input.diaperChanges ?? 0,
      activities: input.activities?.trim() || undefined,
      notes: input.notes?.trim() || undefined,
      suppliesNeeded: input.suppliesNeeded?.trim() || undefined,
    });
    return mapReport(extractSingle<BackendDailyReport>(res, ["data", "report"]));
  },

  async update(id: ID, input: UpdateChildDailyReportInput): Promise<ChildDailyReport> {
    const payload: Record<string, unknown> = {};
    if (input.date !== undefined) payload.date = input.date;
    if (input.mood !== undefined) payload.mood = input.mood;
    if (input.meals !== undefined) payload.meals = input.meals;
    if (input.napStartTime !== undefined) {
      payload.napStartTime = input.napStartTime?.trim() ? input.napStartTime.trim() : null;
    }
    if (input.napEndTime !== undefined) {
      payload.napEndTime = input.napEndTime?.trim() ? input.napEndTime.trim() : null;
    }
    if (input.diaperChanges !== undefined) payload.diaperChanges = input.diaperChanges;
    if (input.activities !== undefined) payload.activities = input.activities.trim();
    if (input.notes !== undefined) payload.notes = input.notes.trim();
    if (input.suppliesNeeded !== undefined) {
      payload.suppliesNeeded = input.suppliesNeeded.trim();
    }

    const res = await api.put<unknown>(`${resolvedEndpoint}/${id}`, payload);
    return mapReport(extractSingle<BackendDailyReport>(res, ["data", "report"]));
  },

  async analyzeWithAi(id: ID): Promise<ChildDailyReport> {
    const res = await api.post<unknown>(`${resolvedEndpoint}/${id}/ai-analyze`, {});
    return mapReport(extractSingle<BackendDailyReport>(res, ["data", "report"]));
  },

  async approveAiSummary(id: ID, aiSummary?: string): Promise<ChildDailyReport> {
    const body = aiSummary !== undefined ? { aiSummary } : {};
    const res = await api.patch<unknown>(`${resolvedEndpoint}/${id}/ai-approve`, body);
    return mapReport(extractSingle<BackendDailyReport>(res, ["data", "report"]));
  },

  async remove(id: ID): Promise<void> {
    await api.delete(`${resolvedEndpoint}/${id}`);
  },
};
