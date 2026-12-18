import type { ID } from "./index";

export type AttendanceStatus = "present" | "absent" | "late" | "excused";

export interface AttendanceClassroomSummary {
  id: ID;
  name: string;
}

export interface AttendanceChildSummary {
  id: ID;
  firstName: string;
  lastName: string;
  name: string;
  classroom: AttendanceClassroomSummary | null;
}

export interface ChildAttendance {
  id: ID;
  date: string;
  status: AttendanceStatus;
  checkInTime: string | null;
  checkOutTime: string | null;
  notes: string;
  child: AttendanceChildSummary | null;
  classroom: AttendanceClassroomSummary | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateAttendanceInput {
  childId: ID;
  date: string;
  status?: AttendanceStatus;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  notes?: string | null;
}

export interface UpdateAttendanceInput {
  date?: string;
  status?: AttendanceStatus;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  notes?: string | null;
}

export interface AttendanceFilters {
  date?: string;
  classroomId?: ID;
}
