"use client";

import { useMemo, useState } from "react";
import { CalendarCheck2, List, Plus, Trash2 } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { useDebounce } from "@/hooks/useDebounce";
import { attendanceService } from "@/services/attendance.service";
import type {
  AttendanceChildSummary,
  AttendanceClassroomSummary,
  AttendanceStatus,
  ChildAttendance,
} from "@/types";
import { LoadingBox } from "@/components/dashboard/LoadingBox";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { attendanceCopy } from "./attendance.copy";
import { AttendanceDailyTable } from "./AttendanceDailyTable";
import { AttendanceFilters } from "./AttendanceFilters";
import { AttendanceFormModal } from "./AttendanceFormModal";
import { AttendanceLogTable } from "./AttendanceLogTable";
import { AttendanceStats } from "./AttendanceStats";
import { getCurrentTimeString, getTodayDateString } from "./attendanceHelpers";

export function AttendanceView() {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const copy = attendanceCopy[isArabic ? "ar" : "en"];
  const today = getTodayDateString();

  const [mode, setMode] = useState<"daily" | "log">("daily");
  const [dailyDate, setDailyDate] = useState(today);
  const [logDate, setLogDate] = useState("");
  const [classroomFilter, setClassroomFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);

  const [formModal, setFormModal] = useState<{
    open: boolean;
    record: ChildAttendance | null;
    defaultChildId?: string;
    defaultDate?: string;
  }>({ open: false, record: null });

  const [recordToDelete, setRecordToDelete] = useState<ChildAttendance | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const [busyChildId, setBusyChildId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const classroomsQuery = useAsync(
    () => attendanceService.listClassrooms(),
    []
  );
  const childrenQuery = useAsync(() => attendanceService.listChildren(), []);

  const attendanceQuery = useAsync(
    () =>
      attendanceService.list({
        date: mode === "daily" ? dailyDate : logDate || undefined,
        classroomId: classroomFilter || undefined,
      }),
    [mode, dailyDate, logDate, classroomFilter]
  );

  const records = useMemo(
    () => attendanceQuery.data ?? [],
    [attendanceQuery.data]
  );
  const allChildren = useMemo(
    () => childrenQuery.data ?? [],
    [childrenQuery.data]
  );

  const classrooms = useMemo(() => {
    const map = new Map<string, AttendanceClassroomSummary>();
    for (const c of classroomsQuery.data ?? []) {
      map.set(c.id, c);
    }
    for (const child of allChildren) {
      if (child.classroom && !map.has(child.classroom.id)) {
        map.set(child.classroom.id, child.classroom);
      }
    }
    for (const r of records) {
      if (r.classroom && !map.has(r.classroom.id)) {
        map.set(r.classroom.id, r.classroom);
      }
    }
    return Array.from(map.values());
  }, [classroomsQuery.data, allChildren, records]);

  const recordByChildId = useMemo(() => {
    const map = new Map<string, ChildAttendance>();
    for (const r of records) {
      if (r.child?.id) map.set(r.child.id, r);
    }
    return map;
  }, [records]);

  const dailyRows = useMemo(() => {
    const classChildren = classroomFilter
      ? allChildren.filter((c) => c.classroom?.id === classroomFilter)
      : allChildren;

    return classChildren.map((child) => ({
      child,
      record: recordByChildId.get(child.id) ?? null,
    }));
  }, [allChildren, classroomFilter, recordByChildId]);

  const filteredDailyRows = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return dailyRows.filter(({ child, record }) => {
      if (statusFilter === "unrecorded" && record !== null) return false;
      if (
        statusFilter &&
        statusFilter !== "unrecorded" &&
        record?.status !== statusFilter
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          child.name,
          child.classroom?.name ?? "",
          record?.notes ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [dailyRows, statusFilter, debouncedSearch]);

  const filteredLogRecords = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    return records.filter((r) => {
      if (
        statusFilter &&
        statusFilter !== "unrecorded" &&
        r.status !== statusFilter
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          r.child?.name ?? "",
          r.classroom?.name ?? "",
          r.notes,
          r.date,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [records, statusFilter, debouncedSearch]);

  const dailyStats = useMemo(() => {
    let present = 0;
    let late = 0;
    let absentOrExcused = 0;
    let unrecorded = 0;
    for (const { record } of dailyRows) {
      if (!record) unrecorded += 1;
      else if (record.status === "present") present += 1;
      else if (record.status === "late") late += 1;
      else absentOrExcused += 1;
    }
    return { present, late, absentOrExcused, unrecorded };
  }, [dailyRows]);

  const logStats = useMemo(() => {
    let present = 0;
    let late = 0;
    let absentOrExcused = 0;
    for (const r of filteredLogRecords) {
      if (r.status === "present") present += 1;
      else if (r.status === "late") late += 1;
      else absentOrExcused += 1;
    }
    return {
      total: filteredLogRecords.length,
      present,
      late,
      absentOrExcused,
    };
  }, [filteredLogRecords]);

  async function handleQuickStatus(
    child: AttendanceChildSummary,
    existing: ChildAttendance | null,
    nextStatus: AttendanceStatus
  ) {
    setBusyChildId(child.id);
    setActionError(null);
    const isAbsentLike = nextStatus === "absent" || nextStatus === "excused";
    const nowTime = dailyDate === today ? getCurrentTimeString() : null;

    try {
      if (existing) {
        await attendanceService.update(existing.id, {
          status: nextStatus,
          checkInTime: isAbsentLike ? null : (existing.checkInTime ?? nowTime),
          checkOutTime: isAbsentLike ? null : existing.checkOutTime,
        });
      } else {
        await attendanceService.create({
          childId: child.id,
          date: dailyDate,
          status: nextStatus,
          checkInTime: isAbsentLike ? null : nowTime,
        });
      }
      attendanceQuery.reload();
    } catch (err) {
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : copy.errors.quickStatus
      );
    } finally {
      setBusyChildId(null);
    }
  }

  async function handleQuickCheckOut(record: ChildAttendance) {
    if (!record.child?.id) return;
    const nowTime = getCurrentTimeString();

    if (
      record.date !== today ||
      (record.checkInTime && nowTime <= record.checkInTime)
    ) {
      setFormModal({ open: true, record });
      return;
    }

    setBusyChildId(record.child.id);
    setActionError(null);
    try {
      await attendanceService.update(record.id, { checkOutTime: nowTime });
      attendanceQuery.reload();
    } catch (err) {
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : copy.errors.quickCheckOut
      );
    } finally {
      setBusyChildId(null);
    }
  }

  async function handleConfirmDelete() {
    if (!recordToDelete) return;
    setDeleting(true);
    setActionError(null);
    try {
      await attendanceService.remove(recordToDelete.id);
      setRecordToDelete(null);
      attendanceQuery.reload();
    } catch (err) {
      setRecordToDelete(null);
      setActionError(
        err instanceof Error && err.message ? err.message : copy.errors.delete
      );
    } finally {
      setDeleting(false);
    }
  }

  const isLoadingInitial =
    (attendanceQuery.loading && !attendanceQuery.data) ||
    (mode === "daily" && childrenQuery.loading && !childrenQuery.data);
  const loadError =
    attendanceQuery.error || (mode === "daily" ? childrenQuery.error : null);

  return (
    <div className="space-y-6">
      {/* العنوان والتبديل بين الأوضاع */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">{copy.title}</h1>
          <p className="mt-1 text-muted">{copy.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-line bg-white p-1 shadow-xs">
            <button
              type="button"
              onClick={() => {
                setMode("daily");
                setStatusFilter("");
              }}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-sm font-bold transition-colors ${
                mode === "daily"
                  ? "bg-primary-soft text-primary"
                  : "text-muted hover:text-ink"
              }`}
            >
              <CalendarCheck2 className="size-4" />
              {copy.modes.daily}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("log");
                if (statusFilter === "unrecorded") setStatusFilter("");
              }}
              className={`inline-flex h-9 items-center gap-1.5 rounded-lg px-4 text-sm font-bold transition-colors ${
                mode === "log"
                  ? "bg-primary-soft text-primary"
                  : "text-muted hover:text-ink"
              }`}
            >
              <List className="size-4" />
              {copy.modes.log}
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              setFormModal({
                open: true,
                record: null,
                defaultDate: mode === "daily" ? dailyDate : today,
              })
            }
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-primary/90 active:scale-95"
          >
            <Plus className="size-5" />
            {copy.addButton}
          </button>
        </div>
      </div>

      {/* بطاقات الملخص */}
      <AttendanceStats
        mode={mode}
        dailyStats={dailyStats}
        logStats={logStats}
        copy={copy.stats}
      />

      {actionError && (
        <div className="flex items-center justify-between rounded-xl border border-absent/30 bg-red-50 px-4 py-3 text-sm font-medium text-absent">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="font-bold underline"
          >
            {copy.actions.dismiss}
          </button>
        </div>
      )}

      {/* شريط الفلاتر والتاريخ */}
      <AttendanceFilters
        mode={mode}
        today={today}
        search={search}
        onSearchChange={setSearch}
        dailyDate={dailyDate}
        onDailyDateChange={setDailyDate}
        logDate={logDate}
        onLogDateChange={setLogDate}
        classroomFilter={classroomFilter}
        onClassroomFilterChange={setClassroomFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        classrooms={classrooms}
        isArabic={isArabic}
        copy={copy.filters}
      />

      {/* الجداول */}
      {loadError || isLoadingInitial ? (
        <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
          <LoadingBox
            error={loadError}
            onRetry={() => {
              attendanceQuery.reload();
              if (mode === "daily") childrenQuery.reload();
            }}
          />
        </div>
      ) : mode === "daily" ? (
        <AttendanceDailyTable
          rows={filteredDailyRows}
          loading={attendanceQuery.loading}
          busyChildId={busyChildId}
          isArabic={isArabic}
          copy={copy}
          onQuickStatus={handleQuickStatus}
          onQuickCheckOut={handleQuickCheckOut}
          onRecordChild={(child) =>
            setFormModal({
              open: true,
              record: null,
              defaultChildId: child.id,
              defaultDate: dailyDate,
            })
          }
          onEdit={(record) => setFormModal({ open: true, record })}
          onDelete={setRecordToDelete}
        />
      ) : (
        <AttendanceLogTable
          records={filteredLogRecords}
          loading={attendanceQuery.loading}
          busyChildId={busyChildId}
          isArabic={isArabic}
          copy={copy}
          onQuickCheckOut={handleQuickCheckOut}
          onEdit={(record) => setFormModal({ open: true, record })}
          onDelete={setRecordToDelete}
        />
      )}

      <AttendanceFormModal
        open={formModal.open}
        record={formModal.record}
        childrenList={allChildren}
        defaultChildId={formModal.defaultChildId}
        defaultDate={formModal.defaultDate}
        onClose={() => setFormModal({ open: false, record: null })}
        onSaved={() => {
          setFormModal({ open: false, record: null });
          attendanceQuery.reload();
        }}
      />

      <ConfirmDialog
        open={Boolean(recordToDelete)}
        variant="danger"
        icon={<Trash2 className="size-6" strokeWidth={2} />}
        title={copy.deleteDialog.title}
        description={
          recordToDelete
            ? copy.deleteDialog.description(
                recordToDelete.child?.name ?? "—",
                recordToDelete.date
              )
            : ""
        }
        confirmLabel={copy.actions.delete}
        cancelLabel={copy.actions.cancel}
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setRecordToDelete(null)}
      />
    </div>
  );
}
