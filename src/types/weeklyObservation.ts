import type { ID } from "./index";

export interface WeeklyObservationClassroomSummary {
  id: ID;
  name: string;
}

export interface WeeklyObservationChildSummary {
  id: ID;
  firstName: string;
  lastName: string;
  name: string;
  classroom: WeeklyObservationClassroomSummary | null;
}

export interface WeeklyObservationOptions {
  socialSkills: string[];
  cognitiveSkills: string[];
  motorSkills: string[];
  languageSkills: string[];
}

export interface ChildWeeklyObservation {
  id: ID;
  weekStartDate: string;
  weekEndDate: string;
  socialSkills: string | null;
  cognitiveSkills: string | null;
  motorSkills: string | null;
  languageSkills: string | null;
  generalNotes: string;
  child: WeeklyObservationChildSummary;
  classroom: WeeklyObservationClassroomSummary | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateWeeklyObservationInput {
  childId: ID;
  weekStartDate: string;
  weekEndDate: string;
  socialSkills?: string | null;
  cognitiveSkills?: string | null;
  motorSkills?: string | null;
  languageSkills?: string | null;
  generalNotes?: string;
}

export interface UpdateWeeklyObservationInput {
  weekStartDate?: string;
  weekEndDate?: string;
  socialSkills?: string | null;
  cognitiveSkills?: string | null;
  motorSkills?: string | null;
  languageSkills?: string | null;
  generalNotes?: string;
}

export interface WeeklyObservationFilters {
  weekStartDate?: string;
  classroomId?: ID;
  childId?: ID;
}
