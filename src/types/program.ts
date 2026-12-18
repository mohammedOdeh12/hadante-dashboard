import type { ID } from "./index";

export type ProgramDayKey =
  | "sunday"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday";

export interface ProgramClassroomSummary {
  id: ID;
  name: string;
}

export interface ClassProgram {
  id: ID;
  name: string;
  description: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  classroom: ProgramClassroomSummary | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface ClassProgramSummary {
  id: ID;
  name: string;
  classroom: ProgramClassroomSummary | null;
}

export interface ClassProgramActivity {
  id: ID;
  name: string;
  description: string;
  dayOfWeek: ProgramDayKey;
  rawDayOfWeek: string;
  startTime: string;
  endTime: string;
  classProgram: ClassProgramSummary | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateClassProgramInput {
  name: string;
  description?: string;
  startDate: string;
  endDate: string;
  classroomId: ID;
  isActive?: boolean;
}

export interface UpdateClassProgramInput {
  name?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  classroomId?: ID;
  isActive?: boolean;
}

export interface CreateClassProgramActivityInput {
  name: string;
  description?: string;
  dayOfWeek: ProgramDayKey;
  startTime: string;
  endTime: string;
  classProgramId: ID;
}

export interface UpdateClassProgramActivityInput {
  name?: string;
  description?: string;
  dayOfWeek?: ProgramDayKey;
  startTime?: string;
  endTime?: string;
  classProgramId?: ID;
}
