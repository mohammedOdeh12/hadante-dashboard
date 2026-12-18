"use client";

import { LogOut, Pencil, Shapes, Trash2 } from "lucide-react";
import type { ChildAttendance } from "@/types";
import {
  formatTimeDisplay,
  getAttendanceStatusMeta,
} from "./attendanceHelpers";
import type { AttendanceCopy } from "./attendance.copy";

interface AttendanceLogTableProps {
  records: ChildAttendance[];
  loading: boolean;
  busyChildId: string | null;
  isArabic: boolean;
  copy: AttendanceCopy;
  onQuickCheckOut: (record: ChildAttendance) => void;
  onEdit: (record: ChildAttendance) => void;
  onDelete: (record: ChildAttendance) => void;
}

export function AttendanceLogTable({
  records,
  loading,
  busyChildId,
  isArabic,
  copy,
  onQuickCheckOut,
  onEdit,
  onDelete,
}: AttendanceLogTableProps) {
  if (records.length === 0) {
    return (
      <div className="rounded-2xl border border-line bg-white py-16 text-center shadow-sm">
        <p className="text-muted">{copy.empty.log}</p>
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
              <th className="px-4 py-3.5 text-start">{copy.table.date}</th>
              <th className="px-4 py-3.5 text-start">{copy.table.child}</th>
              <th className="px-4 py-3.5 text-start">{copy.table.status}</th>
              <th className="px-4 py-3.5 text-start">{copy.table.checkIn}</th>
              <th className="px-4 py-3.5 text-start">{copy.table.checkOut}</th>
              <th className="px-4 py-3.5 text-start">{copy.table.notes}</th>
              <th className="px-4 py-3.5 text-end">{copy.table.actions}</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {records.map((record) => {
              const meta = getAttendanceStatusMeta(record.status);
              const StatusIcon = meta.icon;
              const isBusy = Boolean(
                record.child?.id && busyChildId === record.child.id
              );
              const canCheckOut =
                (record.status === "present" || record.status === "late") &&
                !record.checkOutTime;

              return (
                <tr
                  key={record.id}
                  className="transition-colors hover:bg-page/40"
                >
                  <td
                    dir="ltr"
                    className="px-4 py-3.5 text-start font-semibold text-ink"
                  >
                    {record.date}
                  </td>

                  <td className="px-4 py-3.5">
                    <p className="font-bold text-ink">
                      {record.child?.name ?? "—"}
                    </p>
                    <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-page px-2 py-0.5 text-[11px] font-semibold text-muted">
                      <Shapes className="size-3 text-primary" />
                      {record.classroom?.name ?? copy.table.noClassroom}
                    </span>
                  </td>

                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-bold ${meta.activeButtonClasses}`}
                    >
                      <StatusIcon className="size-3.5" />
                      {isArabic ? meta.labelAr : meta.labelEn}
                    </span>
                  </td>

                  <td
                    dir="ltr"
                    className="px-4 py-3.5 text-start font-semibold text-ink"
                  >
                    {record.checkInTime
                      ? formatTimeDisplay(record.checkInTime)
                      : "—"}
                  </td>

                  <td className="px-4 py-3.5">
                    {record.checkOutTime ? (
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

                  <td className="max-w-52 px-4 py-3.5">
                    {record.notes ? (
                      <p className="line-clamp-2 text-xs text-muted">
                        {record.notes}
                      </p>
                    ) : (
                      <span className="text-xs text-muted">—</span>
                    )}
                  </td>

                  <td className="px-4 py-3.5">
                    <div className="flex items-center justify-end gap-1 text-muted">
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
