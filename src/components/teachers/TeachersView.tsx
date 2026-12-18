"use client";

import { useState } from "react";
import {
  GraduationCap,
  Mail,
  Pencil,
  Phone,
  Plus,
  Shapes,
  Trash2,
  UserCheck,
  X,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { useAsync } from "@/hooks/useAsync";
import { useDebounce } from "@/hooks/useDebounce";
import { teachersService } from "@/services/teachers.service";
import { groupsService } from "@/services/groups.service";
import type { Teacher, TeacherClassroomBadge } from "@/types";
import { LoadingBox } from "@/components/dashboard/LoadingBox";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { SearchInput } from "@/components/ui/SearchInput";
import { SelectDropdown } from "@/components/ui/SelectDropdown";
import {
  AssignTeacherModal,
  type EditingAssignment,
} from "./AssignTeacherModal";

export function TeachersView() {
  const { lang } = useLanguage();
  const isArabic = lang === "ar";

  const [search, setSearch] = useState("");
  const [classroomId, setClassroomId] = useState("");
  const debouncedSearch = useDebounce(search);

  const [modalState, setModalState] = useState<{
    open: boolean;
    defaultTeacherId?: string;
    editingAssignment?: EditingAssignment | null;
  }>({ open: false });

  const [assignmentToRemove, setAssignmentToRemove] = useState<{
    teacherName: string;
    badge: TeacherClassroomBadge;
  } | null>(null);
  const [removing, setRemoving] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const classroomsQuery = useAsync(() => groupsService.list());
  const teachersQuery = useAsync(
    () =>
      teachersService.list({
        search: debouncedSearch,
        classroomId: classroomId || undefined,
      }),
    [debouncedSearch, classroomId]
  );

  const allTeachers = teachersQuery.data ?? [];
  const totalAssignments = allTeachers.reduce(
    (sum, t) => sum + t.assignments.length,
    0
  );

  async function handleConfirmRemove() {
    if (!assignmentToRemove) return;
    setRemoving(true);
    setActionError(null);
    try {
      await teachersService.removeAssignment(assignmentToRemove.badge.assignmentId);
      setAssignmentToRemove(null);
      teachersQuery.reload();
    } catch (err) {
      setAssignmentToRemove(null);
      setActionError(
        err instanceof Error && err.message
          ? err.message
          : isArabic
            ? "تعذر إلغاء تعيين المعلمة من الصف"
            : "Failed to remove teacher assignment"
      );
    } finally {
      setRemoving(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">
            {isArabic ? "المعلمات وتوزيع الصفوف" : "Teachers & Class Assignments"}
          </h1>
          <p className="mt-1 text-muted">
            {isArabic
              ? "إدارة المعلمات وربطهن بالصفوف الدراسية في الحضانة"
              : "Manage nursery teachers and their assigned classrooms"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setModalState({ open: true })}
          className="flex items-center gap-2 rounded-xl bg-primary px-6 py-3 text-lg font-bold text-white shadow-md transition-colors hover:bg-primary/90 active:scale-95"
        >
          {isArabic ? "تعيين معلمة لصف" : "Assign Teacher"}
                    <Plus className="size-5" />

        </button>
      </div>

      {/* بطاقات ملخص سريعة */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 items-center justify-center rounded-xl bg-primary-soft text-primary">
            <GraduationCap className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "إجمالي المعلمات" : "Total Teachers"}
            </p>
            <p className="text-2xl font-bold text-ink">{allTeachers.length}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 items-center justify-center rounded-xl bg-emerald-50 text-present">
            <UserCheck className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "التعيينات النشطة" : "Active Assignments"}
            </p>
            <p className="text-2xl font-bold text-ink">{totalAssignments}</p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-2xl border border-line bg-white p-5 shadow-sm">
          <span className="flex size-12 items-center justify-center rounded-xl bg-amber-50 text-stat-orange">
            <Shapes className="size-6" />
          </span>
          <div>
            <p className="text-sm text-muted">
              {isArabic ? "الصفوف المتاحة" : "Available Classes"}
            </p>
            <p className="text-2xl font-bold text-ink">
              {classroomsQuery.data?.length ?? 0}
            </p>
          </div>
        </div>
      </div>

      {actionError && (
        <div className="flex items-center justify-between rounded-xl border border-absent/30 bg-red-50 px-4 py-3 text-sm font-medium text-absent">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="font-bold underline"
          >
            {isArabic ? "إغلاق" : "Dismiss"}
          </button>
        </div>
      )}

      {/* شريط البحث والفلترة */}
      <div className="rounded-2xl border border-line bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder={
              isArabic
                ? "ابحث باسم المعلمة، البريد، الهاتف، أو الصف..."
                : "Search by teacher name, email, phone, or class..."
            }
            className="min-w-60 flex-1 lg:max-w-xl"
          />

          <div className="flex-1" />

          <SelectDropdown
            value={classroomId}
            onChange={setClassroomId}
            options={[
              { value: "", label: isArabic ? "جميع الصفوف" : "All classes" },
              ...(classroomsQuery.data ?? []).map((c) => ({
                value: String(c.id),
                label: c.name,
              })),
            ]}
            className="min-w-48"
            triggerClassName="h-12 bg-white font-semibold"
          />
        </div>
      </div>

      {/* جدول المعلمات */}
      <div className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
        {teachersQuery.error || !teachersQuery.data ? (
          <LoadingBox error={teachersQuery.error} onRetry={teachersQuery.reload} />
        ) : teachersQuery.data.length === 0 ? (
          <p className="py-16 text-center text-muted">
            {isArabic ? "لا توجد معلمات مطابقة لبحثك" : "No teachers found"}
          </p>
        ) : (
          <div
            className={`overflow-x-auto ${
              teachersQuery.loading ? "opacity-60 transition-opacity" : "transition-opacity"
            }`}
          >
            <table className="w-full min-w-200 text-start">
              <thead className="bg-page text-sm text-muted">
                <tr>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "المعلمة" : "Teacher"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "معلومات التواصل" : "Contact"}
                  </th>
                  <th className="px-6 py-4 text-start font-semibold">
                    {isArabic ? "الصفوف المعينة" : "Assigned Classes"}
                  </th>
                  <th className="px-6 py-4 text-end font-semibold">
                    {isArabic ? "إجراءات" : "Actions"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {teachersQuery.data.map((teacher) => (
                  <tr key={teacher.id} className="transition-colors hover:bg-page/60">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary-soft font-bold text-primary">
                          {(teacher.name?.[0] ?? "T").toUpperCase()}
                        </span>
                        <div>
                          <p className="font-bold text-ink">{teacher.name}</p>
                          <p className="text-xs text-muted" dir="ltr">
                            ID: #{teacher.id}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-sm">
                      {teacher.phone && (
                        <p className="flex items-center gap-1.5 text-ink" dir="ltr">
                          <Phone className="size-3.5 text-muted" />
                          {teacher.phone}
                        </p>
                      )}
                      {teacher.email && (
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted" dir="ltr">
                          <Mail className="size-3.5" />
                          {teacher.email}
                        </p>
                      )}
                      {!teacher.phone && !teacher.email && (
                        <span className="text-muted">—</span>
                      )}
                    </td>

                    <td className="px-6 py-4">
                      {teacher.assignments.length === 0 ? (
                        <span className="text-sm text-muted">
                          {isArabic ? "غير معينة لأي صف" : "No classes assigned"}
                        </span>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {teacher.assignments.map((badge) => (
                            <span
                              key={badge.assignmentId}
                              className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-xs font-bold text-primary"
                            >
                              <span>{badge.classroomName}</span>
                              <button
                                type="button"
                                onClick={() =>
                                  setModalState({
                                    open: true,
                                    editingAssignment: {
                                      assignmentId: String(badge.assignmentId),
                                      teacherId: String(teacher.id),
                                      classroomId: String(badge.classroomId),
                                    },
                                  })
                                }
                                title={isArabic ? "تعديل التعيين" : "Edit assignment"}
                                className="rounded-full p-0.5 transition-colors hover:bg-primary/15"
                              >
                                <Pencil className="size-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setAssignmentToRemove({
                                    teacherName: teacher.name,
                                    badge,
                                  })
                                }
                                title={isArabic ? "إلغاء التعيين" : "Remove assignment"}
                                className="rounded-full p-0.5 transition-colors hover:bg-red-100 hover:text-absent"
                              >
                                <X className="size-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </td>

                    <td className="px-6 py-4 text-end">
                      <button
                        type="button"
                        onClick={() =>
                          setModalState({
                            open: true,
                            defaultTeacherId: String(teacher.id),
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-bold text-ink transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary"
                      >
                        <Plus className="size-3.5" />
                        {isArabic ? "إسناد صف" : "Assign Class"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* مودال التعيين والتعديل */}
      <AssignTeacherModal
        key={
          modalState.open
            ? (modalState.editingAssignment?.assignmentId ??
              modalState.defaultTeacherId ??
              "new")
            : "closed"
        }
        open={modalState.open}
        teachers={allTeachers}
        classrooms={classroomsQuery.data ?? []}
        defaultTeacherId={modalState.defaultTeacherId}
        editingAssignment={modalState.editingAssignment}
        onClose={() => setModalState({ open: false })}
        onSaved={() => {
          setModalState({ open: false });
          teachersQuery.reload();
        }}
      />

      {/* تأكيد إلغاء تعيين معلمة من صف */}
      <ConfirmDialog
        open={Boolean(assignmentToRemove)}
        variant="danger"
        icon={<Trash2 className="size-6" strokeWidth={2} />}
        title={isArabic ? "إلغاء تعيين المعلمة" : "Remove Teacher Assignment"}
        description={
          assignmentToRemove
            ? isArabic
              ? `هل أنت متأكد من إلغاء تعيين المعلمة "${assignmentToRemove.teacherName}" من صف "${assignmentToRemove.badge.classroomName}"؟`
              : `Are you sure you want to unassign "${assignmentToRemove.teacherName}" from "${assignmentToRemove.badge.classroomName}"?`
            : ""
        }
        confirmLabel={isArabic ? "إلغاء التعيين" : "Remove"}
        cancelLabel={isArabic ? "تراجع" : "Cancel"}
        loading={removing}
        onConfirm={handleConfirmRemove}
        onCancel={() => setAssignmentToRemove(null)}
      />
    </div>
  );
}
