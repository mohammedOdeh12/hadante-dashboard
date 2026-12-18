"use client";

import { useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { AttendanceClassroomSummary } from "@/types";
import { SearchInput } from "@/components/ui/SearchInput";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import {
  ATTENDANCE_STATUS_VALUES,
  getAttendanceStatusMeta,
  shiftDateString,
} from "./attendanceHelpers";
import type { AttendanceCopy } from "./attendance.copy";

interface AttendanceFiltersProps {
  mode: "daily" | "log";
  today: string;
  search: string;
  onSearchChange: (value: string) => void;
  dailyDate: string;
  onDailyDateChange: (value: string) => void;
  logDate: string;
  onLogDateChange: (value: string) => void;
  classroomFilter: string;
  onClassroomFilterChange: (value: string) => void;
  statusFilter: string;
  onStatusFilterChange: (value: string) => void;
  classrooms: AttendanceClassroomSummary[];
  isArabic: boolean;
  copy: AttendanceCopy["filters"];
}

export function AttendanceFilters({
  mode,
  today,
  search,
  onSearchChange,
  dailyDate,
  onDailyDateChange,
  logDate,
  onLogDateChange,
  classroomFilter,
  onClassroomFilterChange,
  statusFilter,
  onStatusFilterChange,
  classrooms,
  isArabic,
  copy,
}: AttendanceFiltersProps) {
  const classroomOptions = useMemo(
    () => [
      { value: "", label: copy.allClasses },
      ...classrooms.map((c) => ({ value: c.id, label: c.name })),
    ],
    [classrooms, copy.allClasses]
  );

  const statusOptions = useMemo(
    () => [
      { value: "", label: copy.allStatuses },
      ...(mode === "daily"
        ? [{ value: "unrecorded", label: copy.unrecorded }]
        : []),
      ...ATTENDANCE_STATUS_VALUES.map((val) => {
        const meta = getAttendanceStatusMeta(val);
        return { value: val, label: isArabic ? meta.labelAr : meta.labelEn };
      }),
    ],
    [mode, copy.allStatuses, copy.unrecorded, isArabic]
  );

  return (
    <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center gap-3">
        <SearchInput
          value={search}
          onChange={onSearchChange}
          placeholder={copy.searchPlaceholder}
          className="min-w-56 flex-1 lg:max-w-sm"
        />

        {mode === "daily" ? (
          <div className="inline-flex h-12 items-center gap-1 rounded-xl border border-line bg-page px-1.5">
            <button
              type="button"
              onClick={() => onDailyDateChange(shiftDateString(dailyDate, -1))}
              aria-label={copy.previousDay}
              className="rounded-lg p-1.5 text-muted hover:bg-white hover:text-ink"
            >
              <ChevronRight className="size-4 ltr:rotate-180" />
            </button>
            <input
              type="date"
              value={dailyDate}
              onChange={(e) => e.target.value && onDailyDateChange(e.target.value)}
              className="bg-transparent px-1 text-sm font-bold text-ink outline-none"
            />
            <button
              type="button"
              onClick={() => onDailyDateChange(shiftDateString(dailyDate, 1))}
              aria-label={copy.nextDay}
              className="rounded-lg p-1.5 text-muted hover:bg-white hover:text-ink"
            >
              <ChevronLeft className="size-4 ltr:rotate-180" />
            </button>
            {dailyDate !== today && (
              <button
                type="button"
                onClick={() => onDailyDateChange(today)}
                className="ms-1 rounded-lg bg-primary-soft px-2.5 py-1 text-xs font-bold text-primary"
              >
                {copy.today}
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            <input
              type="date"
              value={logDate}
              onChange={(e) => onLogDateChange(e.target.value)}
              className="h-12 rounded-xl border border-line bg-page px-3 text-sm font-semibold text-ink outline-none focus:border-primary focus:bg-white"
            />
            {logDate && (
              <button
                type="button"
                onClick={() => onLogDateChange("")}
                className="h-12 rounded-xl border border-line px-3 text-xs font-bold text-muted hover:bg-page hover:text-ink"
              >
                {copy.allDates}
              </button>
            )}
          </div>
        )}

        <div className="flex-1" />

        <SelectDropdown
          value={classroomFilter}
          onChange={onClassroomFilterChange}
          options={classroomOptions}
          className="min-w-40"
          triggerClassName="h-12 bg-white font-semibold"
        />

        <SelectDropdown
          value={statusFilter}
          onChange={onStatusFilterChange}
          options={statusOptions}
          className="min-w-40"
          triggerClassName="h-12 bg-white font-semibold"
        />
      </div>
    </div>
  );
}
