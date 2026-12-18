import { api } from "@/lib/api/client";
import type {
  CreateParentInput,
  ID,
  Parent,
  ParentChildSummary,
  ParentFilters,
  UpdateParentInput,
} from "@/types";

interface BackendParentChild {
  id: number | string;
  firstName?: string;
  lastName?: string;
  dateOfBirth?: string | Date | null;
  gender?: string | null;
  status?: string;
}

interface BackendParent {
  id: number | string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string | null;
  isActive?: boolean;
  children?: BackendParentChild[];
  createdAt?: string;
  updatedAt?: string;
}

function extractList(payload: unknown): BackendParent[] {
  if (Array.isArray(payload)) return payload as BackendParent[];
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of ["data", "parents", "items", "results"]) {
      if (Array.isArray(obj[key])) {
        return obj[key] as BackendParent[];
      }
    }
  }
  return [];
}

function extractSingle(payload: unknown): BackendParent {
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    if (obj.data && typeof obj.data === "object") return obj.data as BackendParent;
    if (obj.parent && typeof obj.parent === "object") return obj.parent as BackendParent;
  }
  return payload as BackendParent;
}

function mapChildSummary(raw: BackendParentChild): ParentChildSummary {
  return {
    id: String(raw.id),
    firstName: raw.firstName ?? "",
    lastName: raw.lastName ?? "",
    dateOfBirth: raw.dateOfBirth ? String(raw.dateOfBirth).slice(0, 10) : undefined,
    gender: raw.gender ?? null,
    status: raw.status,
  };
}

function mapParent(raw: BackendParent): Parent {
  const firstName = raw.firstName ?? "";
  const lastName = raw.lastName ?? "";
  const fullName = `${firstName} ${lastName}`.trim() || `#${raw.id}`;
  const children = Array.isArray(raw.children)
    ? raw.children.map(mapChildSummary)
    : undefined;

  return {
    id: String(raw.id),
    firstName,
    lastName,
    name: fullName,
    phone: raw.phone ?? "",
    email: raw.email ?? null,
    isActive: raw.isActive ?? true,
    childrenCount: Array.isArray(raw.children) ? raw.children.length : 0,
    children,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

function matchesFilters(parent: Parent, filters: ParentFilters): boolean {
  const q = filters.search?.trim().toLowerCase();
  if (q) {
    const childrenNames = (parent.children ?? [])
      .map((c) => `${c.firstName} ${c.lastName}`)
      .join(" ");
    const haystack = `${parent.name} ${parent.phone} ${parent.email ?? ""} ${childrenNames}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }

  if (filters.status === "active" && !parent.isActive) return false;
  if (filters.status === "inactive" && parent.isActive) return false;

  return true;
}

export const parentsService = {
  async list(filters: ParentFilters = {}): Promise<Parent[]> {

    const res = await api.get<unknown>("/nursery/parents");
    return extractList(res)
      .map(mapParent)
      .filter((p) => matchesFilters(p, filters));
  },

  async getById(id: ID): Promise<Parent> {
    const res = await api.get<unknown>(`/nursery/parents/${id}`);
    return mapParent(extractSingle(res));
  },

  async create(input: CreateParentInput): Promise<Parent> {
    const res = await api.post<unknown>("/nursery/parents", {
      firstName: input.firstName.trim(),
      lastName: input.lastName.trim(),
      phone: input.phone.trim(),
      email: input.email?.trim() ? input.email.trim() : undefined,
      password: input.password,
    });
    return mapParent(extractSingle(res));
  },

  async update(id: ID, input: UpdateParentInput): Promise<Parent> {
    const payload: Record<string, unknown> = {};
    if (input.firstName !== undefined) payload.firstName = input.firstName.trim();
    if (input.lastName !== undefined) payload.lastName = input.lastName.trim();
    if (input.phone !== undefined) payload.phone = input.phone.trim();
    if (input.email !== undefined && input.email.trim() !== "") {
      payload.email = input.email.trim();
    }
    if (input.isActive !== undefined) payload.isActive = input.isActive;
    if (input.password && input.password.trim() !== "") {
      payload.password = input.password;
    }

    const res = await api.put<unknown>(`/nursery/parents/${id}`, payload);
    return mapParent(extractSingle(res));
  },

  async remove(id: ID): Promise<void> {
    await api.delete(`/nursery/parents/${id}`);
  },
};
