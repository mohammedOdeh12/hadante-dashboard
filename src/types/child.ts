import type { GroupSummary, ID, ParentSummary } from "./index";

export type ChildStatus = "active" | "inactive" | "expired";

export interface Child {
  id: ID;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender?: string | null;
  photoUrl?: string | null;
  status: ChildStatus;
  group: GroupSummary | null;
  classroom?: GroupSummary | null;
  parent: ParentSummary;
  createdAt?: string;
  updatedAt?: string;
}

export interface ChildInput {
  firstName: string;
  lastName: string;
  dateOfBirth?: string;
  gender?: string | null;
  photoUrl?: string | null;
  status?: ChildStatus;
  groupId?: ID | null;
  classroomId?: ID | null;
  parentId: ID;
}

export interface ChildFilters {
  search?: string;
  groupId?: ID;
  classroomId?: ID;
  status?: ChildStatus;
}
