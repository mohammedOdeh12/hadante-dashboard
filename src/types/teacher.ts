import type { ID } from "./index";

export interface TeacherClassroomBadge {
  assignmentId: ID;
  classroomId: ID;
  classroomName: string;
}

export interface Teacher {
  id: ID;
  firstName: string;
  lastName: string;
  name: string;
  email?: string;
  phone?: string;
  role?: string;
  assignments: TeacherClassroomBadge[];
}

export interface ClassTeacherAssignment {
  id: ID;
  teacher: {
    id: ID;
    name: string;
    email?: string;
    phone?: string;
  };
  classroom: {
    id: ID;
    name: string;
  };
  createdAt?: string;
}

export interface AssignTeacherInput {
  teacherId: ID;
  classroomId: ID;
}

export interface UpdateAssignmentInput {
  teacherId?: ID;
  classroomId?: ID;
}

export interface TeacherFilters {
  search?: string;
  classroomId?: ID;
}
