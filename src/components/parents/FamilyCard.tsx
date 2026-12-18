"use client";

import { ChevronRight, MapPin, Phone, SquarePen, UsersRound } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { Family, Parent, ParentRole } from "@/types";

// First letter of the name (shown when there is no photo)
function initial(name: string) {
  return name.trim().charAt(0).toUpperCase();
}

function ParentRow({ parent, role }: { parent: Parent; role: ParentRole }) {
  const { t } = useLanguage();
  return (
    <div className="flex items-center gap-3">
      <span
        className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary-soft bg-cover bg-center font-bold text-primary"
        style={parent.photoUrl ? { backgroundImage: `url(${parent.photoUrl})` } : undefined}
      >
        {!parent.photoUrl && initial(parent.name)}
      </span>
      <div className="min-w-0">
        <p className="truncate font-bold">
          {parent.name} <span className="text-sm font-normal text-muted">({t.parents[role]})</span>
        </p>
        <p className="flex items-center gap-1 text-sm text-muted">
          <Phone className="size-3.5" />
          <span dir="ltr">{parent.phone}</span>
        </p>
      </div>
    </div>
  );
}

export function FamilyCard({ family, onEdit }: { family: Family; onEdit: () => void }) {
  const { t } = useLanguage();
  const headName = family.father?.name ?? family.mother?.name ?? "";

  return (
    <article className="flex flex-col rounded-2xl border border-line bg-white p-6 shadow-sm">
      {/* Header: family name + address + edit */}
      <div className="flex items-start gap-3 border-b border-line pb-5">
        <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
          <UsersRound className="size-6" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-xl font-bold">{t.parents.familyOf(headName)}</h2>
          <p className="mt-1 flex items-center gap-1 text-sm text-muted">
            <MapPin className="size-4 shrink-0" />
            {family.address}
          </p>
        </div>
        <button
          type="button"
          onClick={onEdit}
          title={t.parents.edit}
          className="rounded-lg p-2 text-muted hover:bg-page hover:text-ink"
        >
          <SquarePen className="size-5" />
        </button>
      </div>

      {/* Father + mother */}
      <div className="flex-1 space-y-4 py-5">
        {family.father && <ParentRow parent={family.father} role="father" />}
        {family.mother && <ParentRow parent={family.mother} role="mother" />}
      </div>

      {/* The profile page is not built yet, so this button is disabled for now */}
      <button
        type="button"
        disabled
        title={t.parents.comingSoon}
        className="flex h-12 w-full cursor-not-allowed items-center justify-center gap-2 rounded-xl bg-page font-bold text-ink"
      >
        {t.parents.viewProfile}
        <ChevronRight className="size-4 rtl:rotate-180" />
      </button>
    </article>
  );
}