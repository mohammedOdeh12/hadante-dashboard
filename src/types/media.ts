import type { ID } from "./index";

export type ChildMediaType = "image" | "video";

export interface MediaClassroomSummary {
  id: ID;
  name: string;
}

export interface MediaChildSummary {
  id: ID;
  firstName: string;
  lastName: string;
  name: string;
  classroom: MediaClassroomSummary | null;
}

export interface AlbumMediaItem {
  id: ID;
  mediaUrl: string;
  mediaType: ChildMediaType;
  date: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ChildMediaAlbum {
  id: ID;
  title: string;
  caption: string;
  date: string;
  child: MediaChildSummary | null;
  classroom: MediaClassroomSummary | null;
  itemsCount: number;
  imagesCount: number;
  videosCount: number;
  coverItem: AlbumMediaItem | null;
  items: AlbumMediaItem[];
  createdAt?: string;
  updatedAt?: string;
}

export interface ExternalMediaUrlInput {
  mediaUrl: string;
  mediaType: ChildMediaType;
}

export interface CreateAlbumInput {
  files?: File[];
  externalItems?: ExternalMediaUrlInput[];
  date: string;
  title?: string;
  caption?: string;
  childId?: ID | null;
  classroomId?: ID | null;
}

export interface UpdateAlbumInput {
  date?: string;
  title?: string;
  caption?: string;
  childId?: ID | null;
  classroomId?: ID | null;
}

export interface AddAlbumItemsInput {
  files?: File[];
  externalItems?: ExternalMediaUrlInput[];
}

export interface ChildMediaFilters {
  childId?: ID;
  classroomId?: ID;
  date?: string;
  mediaType?: ChildMediaType;
}
