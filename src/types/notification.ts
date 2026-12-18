import type { ID } from "./index";

export type NotificationType =
  | "general"
  | "attendance"
  | "daily_report"
  | "weekly_observation"
  | "billing"
  | "gallery";

export type NotificationRecipientType = "parent" | "child" | "all_parents";

export interface NotificationParentSummary {
  id: ID;
  firstName: string;
  lastName: string;
  name: string;
  phone: string;
  email?: string | null;
}

export interface NotificationChildSummary {
  id: ID;
  firstName: string;
  lastName: string;
  name: string;
}

export interface NurseryNotification {
  id: ID;
  title: string;
  body: string;
  type: NotificationType;
  recipientType: NotificationRecipientType;
  isRead: boolean;
  readAt: string | null;
  metadata: Record<string, unknown> | null;
  parent: NotificationParentSummary | null;
  child: NotificationChildSummary | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateNotificationInput {
  title: string;
  body: string;
  type?: NotificationType;
  recipientType: NotificationRecipientType;
  parentId?: ID | null;
  childId?: ID | null;
  metadata?: Record<string, unknown> | null;
}

export interface UpdateNotificationInput {
  title?: string;
  body?: string;
  type?: NotificationType;
  isRead?: boolean;
  metadata?: Record<string, unknown> | null;
}

export interface NotificationFilters {
  search?: string;
  type?: NotificationType;
  recipientType?: NotificationRecipientType;
  isRead?: boolean;
  parentId?: ID;
  childId?: ID;
}
