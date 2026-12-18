"use client";

import { Clock, GraduationCap, Pencil, Users } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { formatNumber } from "@/i18n/format";
import { finalPrice } from "@/lib/pricing";
import type { Group } from "@/types";

export function ClassCard({ group, onEdit }: { group: Group; onEdit: () => void }) {
  const { t, lang } = useLanguage();

  // Show the age range in years if both ends are whole years, otherwise in months.
  const inYears = group.minAgeMonths % 12 === 0 && group.maxAgeMonths % 12 === 0;
  const ageRange = inYears
    ? t.classes.ageRange(group.minAgeMonths / 12, group.maxAgeMonths / 12, "years")
    : t.classes.ageRange(group.minAgeMonths, group.maxAgeMonths, "months");

  return (
    <article className="overflow-hidden rounded-2xl border border-line bg-white shadow-sm">
      {/* Top: name + age + edit */}
      <div className="flex items-start justify-between gap-3 border-b border-line bg-primary-soft/40 p-6">
        <div>
          <h2 className="text-2xl font-bold">{group.name}</h2>
          <span className="mt-2 inline-block rounded-lg border border-primary/30 bg-white px-3 py-1 text-sm text-primary">
            {ageRange}
          </span>
        </div>
        <button
          type="button"
          onClick={onEdit}
          title={t.classes.edit}
          className="rounded-lg p-2 text-muted hover:bg-white hover:text-ink"
        >
          <Pencil className="size-5" />
        </button>
      </div>

      <div className="space-y-5 p-6">
        {/* Teacher */}
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
            <GraduationCap className="size-5" />
          </span>
          <div>
            <p className="text-sm text-muted">{t.classes.teacher}</p>
            <p className="font-bold">
              {group.teacher
                ? `${t.classes.teacherTitle} ${group.teacher.name}`.trim()
                : t.classes.noTeacher}
            </p>
          </div>
        </div>

        {/* Students */}
        <div className="flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-orange-50 text-stat-orange">
            <Users className="size-5" />
          </span>
          <div>
            <p className="text-sm text-muted">{t.classes.students}</p>
            <p className="font-bold">{t.classes.studentsCount(group.studentsCount)}</p>
          </div>
        </div>

        {/* Price + late hours */}
        <div className="rounded-xl border border-line bg-page p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-muted">{t.classes.finalPrice}</p>
            <p className="text-primary">
              <span className="text-2xl font-bold">{formatNumber(finalPrice(group.basePrice, group.extraHours), lang)}</span>{" "}
              <span className="text-sm">{t.classes.currency}</span>
            </p>
          </div>
          {group.extraHours > 0 && (
            <p className="mt-3 flex items-center gap-2 border-t border-line pt-3 text-sm text-stat-orange">
              <Clock className="size-4 shrink-0" />
              {t.classes.extraHours(group.extraHours)}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}