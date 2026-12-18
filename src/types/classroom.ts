import type { ID } from "./index";

export interface ClassroomTeacher {
  id: ID;
  name: string;
  email?: string;
  phone?: string;
}

export interface ClassroomChildSummary {
  id: ID;
  firstName: string;
  lastName: string;
  dateOfBirth?: string;
  status?: string;
  parentName?: string;
  parentPhone?: string;
}

export interface Classroom {
  id: ID;
  name: string;
  capacity: number | null;
  minAge: number | null;
  maxAge: number | null;
  childrenCount: number;
  children?: ClassroomChildSummary[];
  teacher: ClassroomTeacher | null;
  teachers: ClassroomTeacher[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ClassroomInput {
  name: string;
  capacity?: number | null;
  minAge?: number | null;
  maxAge?: number | null;
  teacherId?: ID | null;
}

export interface ClassroomFilters {
  search?: string;
}
