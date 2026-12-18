import type { ID } from "./index";

export type AnnouncementType = "general" | "event" | "holiday" | "urgent";

export interface AnnouncementClassroomSummary {
  id: ID;
  name: string;
}

export interface Announcement {
  id: ID;
  title: string;
  content: string;
  type: AnnouncementType;
  isPinned: boolean;
  classroom: AnnouncementClassroomSummary | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateAnnouncementInput {
  title: string;
  content: string;
  type?: AnnouncementType;
  isPinned?: boolean;
  classroomId?: ID | null;
}

export interface UpdateAnnouncementInput {
  title?: string;
  content?: string;
  type?: AnnouncementType;
  isPinned?: boolean;
  classroomId?: ID | null;
}

export interface AnnouncementFilters {
  search?: string;
  type?: AnnouncementType;
  classroomId?: ID;
  globalOnly?: boolean;
  pinnedOnly?: boolean;
}
