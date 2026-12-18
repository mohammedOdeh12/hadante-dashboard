"use client";

import { useEffect, useState } from "react";
import { Loader2, X } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { attendanceService } from "@/services/attendance.service";
import type {
  AttendanceChildSummary,
  AttendanceStatus,
  ChildAttendance,
} from "@/types";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import { attendanceCopy } from "./attendance.copy";
import {
  ATTENDANCE_STATUS_VALUES,
  getAttendanceStatusMeta,
  getCurrentTimeString,
  getTodayDateString,
} from "./attendanceHelpers";

interface AttendanceFormModalProps {
  open: boolean;
  record: ChildAttendance | null;
  childrenList: AttendanceChildSummary[];
  defaultChildId?: string;
  defaultDate?: string;
  onClose: () => void;
  onSaved: () => void;
}

interface AttendanceFormContentProps {
  record: ChildAttendance | null;
  childrenList: AttendanceChildSummary[];
  defaultChildId?: string;
  defaultDate?: string;
  onClose: () => void;
  onSaved: () => void;
}

export function AttendanceFormModal({
  open,
  record,
  childrenList,
  defaultChildId,
  defaultDate,
  onClose,
  onSaved,
}: AttendanceFormModalProps) {
  if (!open) return null;

  return (
    <AttendanceFormContent
      key={
        record
          ? `att-edit-${record.id}`
          : `att-new-${defaultChildId ?? "none"}-${defaultDate ?? "today"}`
      }
      record={record}
      childrenList={childrenList}
      defaultChildId={defaultChildId}
      defaultDate={defaultDate}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
}

function AttendanceFormContent({
  record,
  childrenList,
  defaultChildId,
  defaultDate,
  onClose,
  onSaved,
}: AttendanceFormContentProps) {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";
  const copy = attendanceCopy[isArabic ? "ar" : "en"];
  const formCopy = copy.form;
  const isEdit = Boolean(record);

  const initialDate = record?.date ?? defaultDate ?? getTodayDateString();
  const [childId, setChildId] = useState(
    record?.child?.id ?? defaultChildId ?? ""
  );
  const [date, setDate] = useState(initialDate);
  const [status, setStatus] = useState<AttendanceStatus>(
    record?.status ?? "present"
  );
  const [checkInTime, setCheckInTime] = useState(
    record
      ? (record.checkInTime ?? "")
      : initialDate === getTodayDateString()
        ? getCurrentTimeString()
        : ""
  );
  const [checkOutTime, setCheckOutTime] = useState(record?.checkOutTime ?? "");
  const [notes, setNotes] = useState(record?.notes ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const showTimes = status === "present" || status === "late";

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && !saving) onClose();
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, saving]);

  const childOptions = [
    { value: "", label: formCopy.childPlaceholder },
    ...childrenList.map((c) => ({
      value: c.id,
      label: c.classroom ? `${c.name} — ${c.classroom.name}` : c.name,
    })),
  ];

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!isEdit && !childId) {
      setError(formCopy.errors.childRequired);
      return;
    }
    if (!date) {
      setError(formCopy.errors.dateRequired);
      return;
    }
    if (
      showTimes &&
      checkInTime &&
      checkOutTime &&
      checkInTime >= checkOutTime
    ) {
      setError(formCopy.errors.invalidTimes);
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const payload = {
        date,
        status,
        checkInTime: showTimes && checkInTime ? checkInTime : null,
        checkOutTime: showTimes && checkOutTime ? checkOutTime : null,
        notes: notes.trim() || null,
      };

      if (record) {
        await attendanceService.update(record.id, payload);
      } else {
        await attendanceService.create({
          childId,
          ...payload,
        });
      }
      onSaved();
    } catch (err) {
      setError(
        err instanceof Error && err.message ? err.message : formCopy.errors.save
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-100 flex items-center justify-center p-4"
    >
      <div
        onClick={() => {
          if (!saving) onClose();
        }}
        aria-hidden="true"
        className="fixed inset-0 bg-black/40 backdrop-blur-[2px]"
      />

      <form
        onSubmit={handleSubmit}
        className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-line pb-4">
          <h2 className="text-xl font-bold text-ink">
            {isEdit ? formCopy.editTitle : formCopy.createTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label={copy.actions.close}
            className="rounded-lg p-1.5 text-muted hover:bg-page hover:text-ink disabled:opacity-50"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {error && (
            <div className="rounded-xl border border-absent/30 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-absent">
              {error}
            </div>
          )}

          {/* الطفل */}
          {isEdit && record ? (
            <div className="rounded-xl border border-line bg-page p-3 text-sm">
              <p className="text-xs text-muted">{formCopy.childReadOnlyLabel}</p>
              <p className="mt-0.5 font-bold text-ink">
                {record.child?.name ?? "—"}
                {record.classroom ? ` — ${record.classroom.name}` : ""}
              </p>
            </div>
          ) : (
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-ink">
                {formCopy.childLabel}
              </label>
              <div className={saving ? "pointer-events-none opacity-60" : ""}>
                <SelectDropdown
                  value={childId}
                  onChange={setChildId}
                  options={childOptions}
                  className="w-full"
                  triggerClassName="h-11 bg-page/40 font-semibold"
                />
              </div>
            </div>
          )}

          {/* التاريخ */}
          <div>
            <label
              htmlFor="att-date"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              {formCopy.dateLabel}
            </label>
            <input
              id="att-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              disabled={saving}
              className="h-11 w-full rounded-xl border border-line bg-page/40 px-3 text-sm font-semibold text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
            />
          </div>

          {/* الحالة */}
          <div>
            <span className="mb-1.5 block text-sm font-semibold text-ink">
              {formCopy.statusLabel}
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {ATTENDANCE_STATUS_VALUES.map((val) => {
                const meta = getAttendanceStatusMeta(val);
                const Icon = meta.icon;
                const active = status === val;
                return (
                  <button
                    key={val}
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setStatus(val);
                      if (
                        (val === "present" || val === "late") &&
                        !checkInTime &&
                        date === getTodayDateString()
                      ) {
                        setCheckInTime(getCurrentTimeString());
                      }
                    }}
                    className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border text-xs font-bold transition-all disabled:opacity-60 ${
                      active
                        ? `${meta.activeButtonClasses} shadow-xs`
                        : "border-line bg-page/50 text-muted hover:border-primary/40 hover:text-ink"
                    }`}
                  >
                    <Icon className="size-4" />
                    <span>{isArabic ? meta.labelAr : meta.labelEn}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* أوقات الحضور والانصراف */}
          {showTimes && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="att-checkin"
                    className="text-sm font-semibold text-ink"
                  >
                    {formCopy.checkInLabel}
                  </label>
                  <button
                    type="button"
                    onClick={() => setCheckInTime(getCurrentTimeString())}
                    className="text-[11px] font-bold text-primary hover:underline"
                  >
                    {formCopy.nowButton}
                  </button>
                </div>
                <input
                  id="att-checkin"
                  type="time"
                  value={checkInTime}
                  onChange={(e) => setCheckInTime(e.target.value)}
                  disabled={saving}
                  className="h-11 w-full rounded-xl border border-line bg-page/40 px-3 text-sm font-semibold text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="att-checkout"
                    className="text-sm font-semibold text-ink"
                  >
                    {formCopy.checkOutLabel}
                  </label>
                  <button
                    type="button"
                    onClick={() => setCheckOutTime(getCurrentTimeString())}
                    className="text-[11px] font-bold text-primary hover:underline"
                  >
                    {formCopy.nowButton}
                  </button>
                </div>
                <input
                  id="att-checkout"
                  type="time"
                  value={checkOutTime}
                  onChange={(e) => setCheckOutTime(e.target.value)}
                  disabled={saving}
                  className="h-11 w-full rounded-xl border border-line bg-page/40 px-3 text-sm font-semibold text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
                />
              </div>
            </div>
          )}

          {/* ملاحظات */}
          <div>
            <label
              htmlFor="att-notes"
              className="mb-1.5 block text-sm font-semibold text-ink"
            >
              {formCopy.notesLabel}
            </label>
            <textarea
              id="att-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={saving}
              placeholder={formCopy.notesPlaceholder}
              className="w-full resize-y rounded-xl border border-line bg-page/40 p-3 text-sm leading-relaxed text-ink outline-none transition-colors focus:border-primary focus:bg-white disabled:opacity-60"
            />
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-2.5 border-t border-line pt-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-10 rounded-xl border border-line px-4 text-sm font-semibold text-ink hover:bg-page disabled:opacity-50"
          >
            {copy.actions.cancel}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white hover:bg-primary/90 disabled:opacity-60"
          >
            {saving && <Loader2 className="size-4 animate-spin" />}
            {isEdit ? formCopy.saveChanges : formCopy.saveRecord}
          </button>
        </div>
      </form>
    </div>
  );
}
