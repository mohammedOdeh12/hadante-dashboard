import { api } from "@/lib/api/client";
import type {
  AssignTeacherInput,
  ClassTeacherAssignment,
  ID,
  Teacher,
  TeacherFilters,
  UpdateAssignmentInput,
} from "@/types";

interface BackendUser {
  id: number | string;
  firstName?: string;
  lastName?: string;
  fullName?: string;
  name?: string;
  email?: string;
  phone?: string;
  is_active?: boolean;
  role?: string | { name?: string } | null;
}

interface BackendClassroom {
  id: number | string;
  name?: string;
}

interface BackendAssignment {
  id: number | string;
  teacher?: BackendUser | null;
  classroom?: BackendClassroom | null;
  createdAt?: string;
}

function extractArray<T>(payload: unknown, keys: string[]): T[] {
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

function formatUserName(user?: BackendUser | null): string {
  if (!user) return "—";
  const combined = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
  return combined || user.fullName || user.name || user.email || `#${user.id}`;
}

function extractRoleName(role: BackendUser["role"]): string | undefined {
  if (!role) return undefined;
  if (typeof role === "string") return role;
  if (typeof role === "object" && typeof role.name === "string") return role.name;
  return undefined;
}

function isExcludedRole(role?: string): boolean {
  if (!role) return false;
  const normalized = role.toLowerCase().replace(/[\s_-]+/g, "");
  return normalized === "superadmin" || normalized === "parent";
}

function mapAssignment(raw: BackendAssignment): ClassTeacherAssignment {
  return {
    id: String(raw.id),
    teacher: {
      id: raw.teacher?.id != null ? String(raw.teacher.id) : "",
      name: formatUserName(raw.teacher),
      email: raw.teacher?.email,
      phone: raw.teacher?.phone,
    },
    classroom: {
      id: raw.classroom?.id != null ? String(raw.classroom.id) : "",
      name: raw.classroom?.name ?? "—",
    },
    createdAt: raw.createdAt,
  };
}

async function fetchRawTeachers(): Promise<BackendUser[]> {
  const res = await api.get<unknown>("/nursery/class-teachers/teachers");
  return extractArray<BackendUser>(res, [
    "data",
    "teachers",
    "users",
    "items",
    "results",
  ]);
}

function matchesFilters(teacher: Teacher, filters: TeacherFilters): boolean {
  const q = filters.search?.trim().toLowerCase();
  if (q) {
    const classesText = teacher.assignments.map((a) => a.classroomName).join(" ");
    const haystack = `${teacher.name} ${teacher.email ?? ""} ${teacher.phone ?? ""} ${classesText}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }

  if (filters.classroomId) {
    const hasClass = teacher.assignments.some(
      (a) => String(a.classroomId) === String(filters.classroomId)
    );
    if (!hasClass) return false;
  }

  return true;
}

export const teachersService = {
  async listAssignments(): Promise<ClassTeacherAssignment[]> {
    const res = await api.get<unknown>("/nursery/class-teachers");
    return extractArray<BackendAssignment>(res, ["data", "assignments", "items"]).map(
      mapAssignment
    );
  },

  async getAssignmentById(id: ID): Promise<ClassTeacherAssignment> {
    const res = await api.get<unknown>(`/nursery/class-teachers/${id}`);
    return mapAssignment(extractSingle<BackendAssignment>(res, ["data", "assignment"]));
  },

  async getByClassroom(classroomId: ID): Promise<ClassTeacherAssignment[]> {
    const res = await api.get<unknown>(`/nursery/class-teachers/classroom/${classroomId}`);
    return extractArray<BackendAssignment>(res, ["data", "teachers", "assignments"]).map(
      mapAssignment
    );
  },

  async list(filters: TeacherFilters = {}): Promise<Teacher[]> {

    const [rawUsers, assignments] = await Promise.all([
      fetchRawTeachers(),
      this.listAssignments(),
    ]);

    const teachersMap = new Map<string, Teacher>();

    for (const u of rawUsers) {
      if (u.id == null) continue;
      const id = String(u.id);
      const role = extractRoleName(u.role);
      if (isExcludedRole(role)) continue;

      teachersMap.set(id, {
        id,
        firstName: u.firstName ?? "",
        lastName: u.lastName ?? "",
        name: formatUserName(u),
        email: u.email,
        phone: u.phone,
        role,
        assignments: [],
      });
    }

    for (const item of assignments) {
      const tId = String(item.teacher.id);
      if (!tId) continue;

      if (!teachersMap.has(tId)) {
        const parts = item.teacher.name.split(" ");
        teachersMap.set(tId, {
          id: tId,
          firstName: parts[0] ?? "",
          lastName: parts.slice(1).join(" "),
          name: item.teacher.name,
          email: item.teacher.email,
          phone: item.teacher.phone,
          assignments: [],
        });
      }

      teachersMap.get(tId)!.assignments.push({
        assignmentId: item.id,
        classroomId: item.classroom.id,
        classroomName: item.classroom.name,
      });
    }

    return Array.from(teachersMap.values()).filter((t) => matchesFilters(t, filters));
  },

  async assign(input: AssignTeacherInput): Promise<ClassTeacherAssignment> {
    const res = await api.post<unknown>("/nursery/class-teachers", {
      teacherId: Number(input.teacherId),
      classroomId: Number(input.classroomId),
    });
    return mapAssignment(extractSingle<BackendAssignment>(res, ["data", "assignment"]));
  },

  async updateAssignment(
    assignmentId: ID,
    input: UpdateAssignmentInput
  ): Promise<ClassTeacherAssignment> {
    const payload: Record<string, unknown> = {};
    if (input.teacherId !== undefined) payload.teacherId = Number(input.teacherId);
    if (input.classroomId !== undefined) payload.classroomId = Number(input.classroomId);

    const res = await api.put<unknown>(`/nursery/class-teachers/${assignmentId}`, payload);
    return mapAssignment(extractSingle<BackendAssignment>(res, ["data", "assignment"]));
  },

  async removeAssignment(assignmentId: ID): Promise<void> {
    await api.delete(`/nursery/class-teachers/${assignmentId}`);
  },
};
