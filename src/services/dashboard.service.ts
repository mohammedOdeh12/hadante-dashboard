import { api } from "@/lib/api/client";
import type {
  DashboardOverviewResponse,
  DashboardStats,
  RecentActivity,
  RevenuePoint,
  TodayAttendance,
} from "@/types/dashboard";

let cachedPromise: Promise<DashboardOverviewResponse> | null = null;
let cachedMonths = 6;
let cacheTimestamp = 0;
const CACHE_TTL_MS = 3000;

function fetchOverview(months = 6): Promise<DashboardOverviewResponse> {
  const now = Date.now();
  if (cachedPromise && cachedMonths === months && now - cacheTimestamp < CACHE_TTL_MS) {
    return cachedPromise;
  }

  cachedMonths = months;
  cacheTimestamp = now;
  cachedPromise = api
    .get<DashboardOverviewResponse>("/nursery/dashboard", { months })
    .catch((err) => {
      cachedPromise = null;
      throw err;
    });

  return cachedPromise;
}

export const dashboardService = {
  async getStats(): Promise<DashboardStats> {
    const res = await fetchOverview(6);
    return res.stats;
  },

  async getTodayAttendance(): Promise<TodayAttendance> {
    const res = await fetchOverview(6);
    return res.attendance;
  },

  async getRevenue(months = 6): Promise<RevenuePoint[]> {
    const res = await fetchOverview(months);
    return res.revenue;
  },

  async getRecentActivities(limit = 4): Promise<RecentActivity[]> {
    const res = await fetchOverview(6);
    return res.activities.slice(0, limit);
  },
};