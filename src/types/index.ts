export * from "./login";
export * from "./dashboard";
export * from "./child";
export * from "./classroom";
export * from "./teacher";
export * from "./parent";
export * from "./invoice";
export * from "./dailyReport";
export * from "./notification";
export * from "./program";
export * from "./announcement";
export * from "./attendance";
export * from "./media";
export * from "./weeklyObservation";







import type { Parent } from "./parent";

export type ID = string;

// ---------- Groups (classes) ----------
export interface GroupSummary {
  id: ID;
  name: string;
}

export interface TeacherSummary {
  id: ID;
  name: string;
}

export interface Group extends GroupSummary {
  minAgeMonths: number;
  maxAgeMonths: number;
  teacher: TeacherSummary | null;
  studentsCount: number;
  basePrice: number;
  extraHours: number;
}

export interface GroupInput {
  name: string;
  minAgeMonths: number;
  maxAgeMonths: number;
  teacherId: ID | null;
  studentsCount: number;
  basePrice: number;
  extraHours: number;
}

// ---------- Parents ----------
export interface ParentSummary {
  id: ID;
  name: string;
  phone: string;
}

export type ParentRole = "father" | "mother";

export interface Family {
  id: ID;
  address: string;
  father: Parent | null;
  mother: Parent | null;
}

export interface ParentInput {
  name: string;
  phone: string;
  workplace: string | null;
  password?: string;
}

export interface FamilyInput {
  address: string;
  father: ParentInput | null;
  mother: ParentInput | null;
}

// ---------- Subscriptions (Legacy Mock Compatibility) ----------
export type SubscriptionStatus = "active" | "expiring" | "expired" | "pending";
export type SubscriptionPlan = "full_time" | "part_time" | "daily";

export interface Subscription {
  id: ID;
  invoiceNumber: string;
  child: { id: ID; name: string };
  parent: ParentSummary;
  plan: SubscriptionPlan;
  amount: number;
  startDate: string;
  endDate: string;
  status: SubscriptionStatus;
  paidAt: string | null;
}

export interface SubscriptionStats {
  collectedThisMonth: number;
  pendingCount: number;
  overdueCount: number;
}

export interface SubscriptionFilters {
  search?: string;
  status?: SubscriptionStatus;
  date?: string;
}

// ---------- Daily reports ----------
export type MealType = "breakfast" | "lunch" | "snack";
export type MealAmount = "all" | "half" | "none";
export type Mood = "happy" | "calm" | "sad" | "active" | "tired";

export type DailyReportMeals = Record<MealType, MealAmount | null>;

export interface NapTime {
  from: string;
  to: string;
}

export interface DailyReportInput {
  childIds: ID[];
  date: string;
  meals: DailyReportMeals;
  nap: NapTime | null;
  mood: Mood | null;
  notes: string;
}

export interface DailyReport {
  id: ID;
  child: { id: ID; name: string };
  date: string;
  meals: DailyReportMeals;
  nap: NapTime | null;
  mood: Mood | null;
  notes: string;
  createdAt: string;
}

// ---------- Weekly notes ----------
export interface WeeklyScores {
  participation: number;
  focus: number;
  behavior: number;
}

export interface WeeklyNote {
  id: ID;
  child: { id: ID; name: string };
  weekStart: string;
  scores: WeeklyScores;
  skills: string[];
  behaviorProgress: string;
  recommendations: string;
  updatedAt: string;
}

export interface WeeklyNoteInput {
  childId: ID;
  weekStart: string;
  scores: WeeklyScores;
  skills: string[];
  behaviorProgress: string;
  recommendations: string;
}

// ---------- Program & schedule ----------
export interface ScheduleItem {
  id: ID;
  time: string;
  activity: string;
}

export interface ScheduleItemInput {
  time: string;
  activity: string;
}

export type WeekDay = "sunday" | "monday" | "tuesday" | "wednesday" | "thursday";

export interface DayProgram {
  day: WeekDay;
  mainEvent: string;
  notes: string;
}

// ---------- Settings ----------
export interface ProfileInput {
  name: string;
  email: string;
  password?: string;
}

export interface Facility {
  name: string;
  phone: string;
  address: string;
  logoUrl: string | null;
  primaryColor: string;
}

export type BillingStatus = "active" | "expired";

export interface BillingInvoice {
  id: ID;
  invoiceNumber: string;
  planName: string;
  date: string;
  amount: number;
  status: "paid" | "unpaid";
}

export interface BillingInfo {
  planName: string;
  status: BillingStatus;
  price: number;
  endDate: string;
  invoices: BillingInvoice[];
}

export type StaffRole = "headTeacher" | "teacher" | "assistant" | "nurse" | "cook" | "driver";

export interface Staff {
  id: ID;
  name: string;
  role: StaffRole;
  dateOfBirth: string;
  area: string;
  phone: string;
  photoUrl?: string | null;
}
