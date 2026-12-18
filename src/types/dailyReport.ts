import type { ID } from "./index";

export type ChildMood = "happy" | "calm" | "tired" | "fussy" | "sick";

export type ChildMealKey = "breakfast" | "lunch" | "snack";

export type AiFollowUpLevel = "normal" | "watch" | "attention";
export type AiLikelihood = "low" | "medium" | "high";

export interface AiPatternPrediction {
  observation: string;
  likelihood: AiLikelihood;
  basis: string;
}

export interface ChildReportAiInsights {
  followUpLevel: AiFollowUpLevel;
  confidenceNote: string;
  highlights: string[];
  patternsAndPredictions: AiPatternPrediction[];
  homeRecommendations: string[];
}

export interface ChildDailyReportMeals {
  breakfast?: string;
  lunch?: string;
  snack?: string;
  [key: string]: string | undefined;
}

export interface DailyReportChildSummary {
  id: ID;
  firstName: string;
  lastName: string;
  name: string;
}

export interface DailyReportClassroomSummary {
  id: ID;
  name: string;
}

export interface ChildDailyReport {
  id: ID;
  date: string;
  mood: ChildMood;
  meals: ChildDailyReportMeals | null;
  napStartTime: string | null;
  napEndTime: string | null;
  diaperChanges: number;
  activities: string;
  notes: string;
  suppliesNeeded: string;
  aiSummary?: string | null;
  aiInsights?: ChildReportAiInsights | null;
  isAiApproved?: boolean;
  aiGeneratedAt?: string | null;
  child: DailyReportChildSummary;
  classroom: DailyReportClassroomSummary | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateChildDailyReportInput {
  childId: ID;
  date: string;
  mood?: ChildMood;
  meals?: ChildDailyReportMeals;
  napStartTime?: string;
  napEndTime?: string;
  diaperChanges?: number;
  activities?: string;
  notes?: string;
  suppliesNeeded?: string;
}

export interface UpdateChildDailyReportInput {
  date?: string;
  mood?: ChildMood;
  meals?: ChildDailyReportMeals;
  napStartTime?: string | null;
  napEndTime?: string | null;
  diaperChanges?: number;
  activities?: string;
  notes?: string;
  suppliesNeeded?: string;
}

export interface ChildDailyReportFilters {
  search?: string;
  date?: string;
  classroomId?: ID;
}
