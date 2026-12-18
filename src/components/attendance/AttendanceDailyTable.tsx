"use client";

import { LogOut, Pencil, Plus, Shapes, Trash2 } from "lucide-react";
import type {
  AttendanceChildSummary,
  AttendanceStatus,
  ChildAttendance,
} from "@/types";
import {
  ATTENDANCE_STATUS_VALUES,
  formatTimeDisplay,
  getAttendanceStatusMeta,
} from "./attendanceHelpers";
import type { AttendanceCopy } from "./attendance.copy";

export interface DailyAttendanceRow {
  child: AttendanceChildSummary;
  record: ChildAttendance | null;
}

interface AttendanceDailyTableProps {
  rows: DailyAttendanceRow[];
  loading: boolean;
  busyChildId: string | null;
  isArabic: boolean;
  copy: AttendanceCopy;
  onQuickStatus: (
    child: AttendanceChildSummary,
    existing: ChildAttendance | null,
    nextStatus: AttendanceStatus
  ) => void;
  onQuickCheckOut: (record: ChildAttendance) => void;
  onRecordChild: (child: AttendanceChildSummary) => void;
  onEdit: (record: ChildAttendance) => void;
  onDelete: (record: ChildAttendance) => void;
}

export function AttendanceDailyTable({
  rows,
  loading,
  busyChildId,
  isArabic,
  copy,
  onQuickStatus,
  onQuickCheckOut,
  onRecordChild,
  onEdit,
  onDelete,
}: AttendanceDailyTableProps) {
  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-white py-16 text-center shadow-sm">
        <p className="text-muted">{copy.empty.daily}</p>
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-2xl border border-line bg-white shadow-sm ${
        loading ? "opacity-60 transition-opacity" : "transition-opacity"
      }`}
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-205 text-start text-sm">
          <thead className="border-b border-line bg-page/60 text-xs font-bold text-muted">
            <tr>
              <th className="px-4 py-3.5 text-start">{copy.table.child}</th>
              <th className="px-4 py-3.5 text-start">{copy.table.status}</th>
              <th className="px-4 py-3.5 text-start">{copy.table.checkIn}</th>
              <th className="px-4 py-3.5 text-start">{copy.table.checkOut}</th>
              <th className="px-4 py-3.5 text-start">{copy.table.notes}</th>
              <th className="px-4 py-3.5 text-end">{copy.table.actions}</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {rows.map(({ child, record }) => {
              const isBusy = busyChildId === child.id;
              const canCheckOut =
                record &&
                (record.status === "present" || record.status === "late") &&
                !record.checkOutTime;

              return (
                <tr
                  key={child.id}
                  className="transition-colors hover:bg-page/40"
                >
                  {/* الطفل والصف */}
                  <td className="px-4 py-3.5">
                    <p className="font-bold text-ink">{child.name}</p>
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-page px-2 py-0.5 text-[11px] font-semibold text-muted">
                      <Shapes className="size-3 text-primary" />
                      {child.classroom?.name ?? copy.table.noClassroom}
                    </span>
                  </td>

                  {/* أزرار التحضير السريع */}
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {ATTENDANCE_STATUS_VALUES.map((val) => {
                        const meta = getAttendanceStatusMeta(val);
                        const Icon = meta.icon;
                        const active = record?.status === val;

                        return (
                          <button
                            key={val}
                            type="button"
                            disabled={isBusy}
                            onClick={() => onQuickStatus(child, record, val)}
                            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-bold transition-all disabled:opacity-50 ${
                              active
                                ? `${meta.activeButtonClasses} shadow-xs`
                                : "border-line bg-white text-muted hover:border-primary/40 hover:text-ink"
                            }`}
                          >
                            <Icon className="size-3.5" />
                            <span>{isArabic ? meta.labelAr : meta.labelEn}</span>
                          </button>
                        );
                      })}
                    </div>
                  </td>

                  {/* وقت الحضور */}
                  <td
                    dir="ltr"
                    className="px-4 py-3.5 text-start font-semibold text-ink"
                  >
                    {record?.checkInTime
                      ? formatTimeDisplay(record.checkInTime)
                      : "—"}
                  </td>

                  {/* وقت الانصراف */}
                  <td className="px-4 py-3.5">
                    {record?.checkOutTime ? (
                      <span dir="ltr" className="font-semibold text-ink">
                        {formatTimeDisplay(record.checkOutTime)}
                      </span>
                    ) : canCheckOut ? (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onQuickCheckOut(record)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-primary/30 bg-primary-soft/60 px-2.5 text-xs font-bold text-primary transition-colors hover:bg-primary-soft disabled:opacity-50"
                      >
                        <LogOut className="size-3.5 rtl:rotate-180" />
                        <span>{copy.actions.quickCheckOut}</span>
                      </button>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>

                  {/* الملاحظات */}
                  <td className="max-w-52 px-4 py-3.5">
                    {record?.notes ? (
                      <p className="line-clamp-2 text-xs text-muted">
                        {record.notes}
                      </p>
                    ) : (
                      <span className="text-xs text-muted">—</span>
                    )}
                  </td>

                  {/* الإجراءات */}
                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-1 text-muted">
                      {record ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onEdit(record)}
                            title={copy.actions.edit}
                            className="rounded-lg p-1.5 transition-colors hover:bg-page hover:text-ink disabled:opacity-50"
                          >
                            <Pencil className="size-4" />
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => onDelete(record)}
                            title={copy.actions.delete}
                            className="rounded-lg p-1.5 transition-colors hover:bg-red-50 hover:text-absent disabled:opacity-50"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => onRecordChild(child)}
                          title={copy.actions.record}
                          className="inline-flex h-8 items-center gap-1 rounded-lg border border-line px-2.5 text-xs font-bold text-ink transition-colors hover:border-primary hover:text-primary disabled:opacity-50"
                        >
                          <Plus className="size-3.5" />
                          <span>{copy.actions.record}</span>
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
