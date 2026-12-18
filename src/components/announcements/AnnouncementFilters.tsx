"use client";

import { useMemo } from "react";
import { Pin } from "lucide-react";
import type { AnnouncementClassroomSummary } from "@/types";
import { SearchInput } from "@/components/ui/SearchInput";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import {
  ANNOUNCEMENT_TYPE_VALUES,
  getAnnouncementTypeMeta,
} from "./announcementHelpers";
import type { AnnouncementsCopy } from "./announcements.copy";

export const GLOBAL_SCOPE_VALUE = "__global__";

interface AnnouncementFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  typeFilter: string;
  onTypeFilterChange: (value: string) => void;
  audienceFilter: string;
  onAudienceFilterChange: (value: string) => void;
  pinnedOnly: boolean;
  onTogglePinnedOnly: () => void;
  classrooms: AnnouncementClassroomSummary[];
  isArabic: boolean;
  copy: AnnouncementsCopy["filters"];
}

export function AnnouncementFilters({
  search,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  audienceFilter,
  onAudienceFilterChange,
  pinnedOnly,
  onTogglePinnedOnly,
  classrooms,
  isArabic,
  copy,
}: AnnouncementFiltersProps) {
  const typeOptions = useMemo(
    () => [
      { value: "", label: copy.allTypes },
      ...ANNOUNCEMENT_TYPE_VALUES.map((val) => {
        const meta = getAnnouncementTypeMeta(val);
        return { value: val, label: isArabic ? meta.labelAr : meta.labelEn };
      }),
    ],
    [copy.allTypes, isArabic]
  );

  const audienceOptions = useMemo(
    () => [
      { value: "", label: copy.allAnnouncements },
      { value: GLOBAL_SCOPE_VALUE, label: copy.generalAllNursery },
      ...classrooms.map((c) => ({ value: c.id, label: c.name })),
    ],
    [classrooms, copy.allAnnouncements, copy.generalAllNursery]
  );

  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={search}
          onChange={onSearchChange}
          placeholder={copy.searchPlaceholder}
          className="min-w-60 flex-1 lg:max-w-md"
        />

        <div className="flex-1" />

        <SelectDropdown
          value={typeFilter}
          onChange={onTypeFilterChange}
          options={typeOptions}
          className="min-w-40"
          triggerClassName="h-12 bg-white font-semibold"
        />

        <SelectDropdown
          value={audienceFilter}
          onChange={onAudienceFilterChange}
          options={audienceOptions}
          className="min-w-48"
          triggerClassName="h-12 bg-white font-semibold"
        />

        <button
          type="button"
          onClick={onTogglePinnedOnly}
          className={`inline-flex h-12 items-center gap-1.5 rounded-xl border px-4 text-sm font-semibold transition-colors ${
            pinnedOnly
              ? "border-primary bg-primary-soft text-primary"
              : "border-line bg-page text-ink hover:border-primary hover:text-primary"
          }`}
        >
          <Pin className="size-4" />
          {copy.pinnedOnly}
        </button>
      </div>
    </div>
  );
}
