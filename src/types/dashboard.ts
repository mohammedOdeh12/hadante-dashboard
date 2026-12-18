export type ActivityType =
  | "child_registered"
  | "subscription_renewed"
  | "daily_report_sent"
  | "system_alert";

export interface DashboardStats {
  totalChildren: number;
  totalChildrenChange: number;
  activeSubscriptions: number;
  activeSubscriptionsChange: number;
  reportsSentToday: number;
  reportsChange: number;
  monthlyRevenue: number;
  monthlyRevenueChange: number;
  updatedAt: string;
}

export interface TodayAttendance {
  present: number;
  absent: number;
  excused: number;
}

export interface RevenuePoint {
  month: string;
  amount: number;
}

export interface RecentActivity {
  id: string | number;
  type: ActivityType;
  actorName: string;
  message?: string;
  createdAt: string;
}

export interface DashboardOverviewResponse {
  success: boolean;
  stats: DashboardStats;
  attendance: TodayAttendance;
  revenue: RevenuePoint[];
  activities: RecentActivity[];
}

export type AttendanceSummary = TodayAttendance;
export type Activity = RecentActivity;