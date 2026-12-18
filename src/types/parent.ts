import type { ID } from "./index";

export interface ParentChildSummary {
  id: ID;
  firstName: string;
  lastName: string;
  dateOfBirth?: string;
  gender?: string | null;
  status?: string;
}

export interface Parent {
  id: ID;
  name: string;
  phone: string;
  firstName?: string;
  lastName?: string;
  email?: string | null;
  isActive?: boolean;
  childrenCount?: number;
  children?: ParentChildSummary[];
  workplace?: string | null;
  photoUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateParentInput {
  firstName: string;
  lastName: string;
  phone: string;
  email?: string;
  password: string;
}

export interface UpdateParentInput {
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  isActive?: boolean;
  password?: string;
}

export interface ParentFilters {
  search?: string;
  status?: "active" | "inactive";
}
