"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowUpRight,
  Contact,
  Loader2,
  Search,
  Shapes,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { useLanguage } from "@/i18n/LanguageProvider";
import { api } from "@/lib/api/client";
import { navItems } from "./navItems";

type ResultCategory = "page" | "child" | "parent" | "classroom";

interface SearchResultItem {
  id: string;
  category: ResultCategory;
  title: string;
  subtitle?: string;
  href: string;
  icon: LucideIcon;
}

function extractList(payload: unknown): Record<string, unknown>[] {
  if (Array.isArray(payload)) return payload as Record<string, unknown>[];
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const key of ["data", "items", "results", "children", "parents", "classrooms"]) {
      if (Array.isArray(obj[key])) {
        return obj[key] as Record<string, unknown>[];
      }
    }
  }
  return [];
}

function getItemTitle(item: Record<string, unknown>): string {
  const direct = item.full_name ?? item.name ?? item.title;
  if (typeof direct === "string" && direct.trim()) return direct.trim();

  const first = typeof item.first_name === "string" ? item.first_name.trim() : "";
  const last = typeof item.last_name === "string" ? item.last_name.trim() : "";
  return `${first} ${last}`.trim();
}

async function fetchBackendMatches(query: string): Promise<SearchResultItem[]> {
  const q = query.toLowerCase();

  const [childrenRes, parentsRes, classroomsRes] = await Promise.allSettled([
    api.get<unknown>("/nursery/children", { search: query }),
    api.get<unknown>("/nursery/parents", { search: query }),
    api.get<unknown>("/nursery/classrooms", { search: query }),
  ]);

  const results: SearchResultItem[] = [];

  if (childrenRes.status === "fulfilled") {
    for (const item of extractList(childrenRes.value)) {
      const title = getItemTitle(item);
      if (!title || !title.toLowerCase().includes(q)) continue;
      const classroom =
        item.classroom && typeof item.classroom === "object" && "name" in item.classroom
          ? String((item.classroom as { name: unknown }).name ?? "")
          : undefined;
      results.push({
        id: `child-${String(item.id ?? title)}`,
        category: "child",
        title,
        subtitle: classroom,
        href: `/children?search=${encodeURIComponent(title)}`,
        icon: Users,
      });
    }
  }

  if (parentsRes.status === "fulfilled") {
    for (const item of extractList(parentsRes.value)) {
      const title = getItemTitle(item);
      const phone = typeof item.phone === "string" ? item.phone : "";
      if (!title) continue;
      if (!title.toLowerCase().includes(q) && !phone.includes(q)) continue;
      results.push({
        id: `parent-${String(item.id ?? title)}`,
        category: "parent",
        title,
        subtitle: phone || (typeof item.email === "string" ? item.email : undefined),
        href: `/parents?search=${encodeURIComponent(title)}`,
        icon: Contact,
      });
    }
  }

  if (classroomsRes.status === "fulfilled") {
    for (const item of extractList(classroomsRes.value)) {
      const title = getItemTitle(item);
      if (!title || !title.toLowerCase().includes(q)) continue;
      results.push({
        id: `classroom-${String(item.id ?? title)}`,
        category: "classroom",
        title,
        subtitle: typeof item.age_group === "string" ? item.age_group : undefined,
        href: `/classes?search=${encodeURIComponent(title)}`,
        icon: Shapes,
      });
    }
  }

  return results.slice(0, 9);
}

export function GlobalSearch() {
  const { t } = useLanguage();
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [remoteResults, setRemoteResults] = useState<SearchResultItem[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const isArabic = /[\u0600-\u06FF]/.test(t.common.searchPlaceholder);

  const pageResults = useMemo<SearchResultItem[]>(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return navItems
      .filter((item) => t.nav[item.labelKey].toLowerCase().includes(q))
      .map((item) => ({
        id: `page-${item.href}`,
        category: "page" as const,
        title: t.nav[item.labelKey],
        href: item.href,
        icon: item.icon,
      }));
  }, [query, t.nav]);

  const allResults = useMemo(
    () => [...pageResults, ...remoteResults],
    [pageResults, remoteResults]
  );

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return;

    let cancelled = false;
    const timer = setTimeout(async () => {
      const matches = await fetchBackendMatches(trimmed);
      if (!cancelled) {
        setRemoteResults(matches);
        setLoading(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleChange(value: string) {
    setQuery(value);
    setActiveIndex(-1);
    if (!value.trim()) {
      setOpen(false);
      setLoading(false);
      setRemoteResults([]);
      return;
    }
    setOpen(true);
    setLoading(true);
  }

  function handleClear() {
    setQuery("");
    setOpen(false);
    setLoading(false);
    setRemoteResults([]);
    setActiveIndex(-1);
    inputRef.current?.focus();
  }

  function handleSelect(item: SearchResultItem) {
    setOpen(false);
    setQuery("");
    setRemoteResults([]);
    setActiveIndex(-1);
    router.push(item.href);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || allResults.length === 0) {
      if (e.key === "Escape") setOpen(false);
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % allResults.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? allResults.length - 1 : prev - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const target = allResults[activeIndex >= 0 ? activeIndex : 0];
      if (target) handleSelect(target);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const categoryLabels: Record<ResultCategory, string> = isArabic
    ? { page: "صفحة", child: "طفل", parent: "ولي أمر", classroom: "صف" }
    : { page: "Page", child: "Child", parent: "Parent", classroom: "Class" };

  const activeOptionId =
    activeIndex >= 0 && allResults[activeIndex]
      ? `search-option-${allResults[activeIndex].id}`
      : undefined;

  return (
    <div ref={containerRef} className="relative hidden w-full max-w-xs md:block">
      <Search className="pointer-events-none absolute inset-y-0 inset-s-3 my-auto size-5 text-muted" />
      <input
        ref={inputRef}
        type="text"
        role="combobox"
        value={query}
        onFocus={() => query.trim() && setOpen(true)}
        onChange={(e) => handleChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={t.common.searchPlaceholder}
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-controls="global-search-listbox"
        aria-autocomplete="list"
        aria-activedescendant={activeOptionId}
        className="h-11 w-full rounded-xl border border-line bg-page ps-10 pe-9 text-sm outline-none transition-colors focus:border-primary focus:bg-white"
      />

      {query && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Clear search"
          className="absolute inset-y-0 inset-e-2.5 my-auto flex size-6 items-center justify-center rounded-lg text-muted hover:bg-page hover:text-ink"
        >
          {loading ? <Loader2 className="size-4 animate-spin text-primary" /> : <X className="size-4" />}
        </button>
      )}

      {/* القائمة المنسدلة للنتائج */}
      {open && (
        <div
          id="global-search-listbox"
          role="listbox"
          className="absolute inset-x-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-2xl border border-line bg-white p-1.5 shadow-xl"
        >
          {allResults.length === 0 ? (
            <div className="px-4 py-6 text-center text-sm text-muted">
              {loading
                ? isArabic
                  ? "جارٍ البحث..."
                  : "Searching..."
                : isArabic
                  ? `لا توجد نتائج مطابقة لـ "${query}"`
                  : `No results found for "${query}"`}
            </div>
          ) : (
            <ul role="none" className="space-y-0.5">
              {allResults.map((item, idx) => {
                const Icon = item.icon;
                const isHighlighted = idx === activeIndex;
                return (
                  <li key={item.id} role="none">
                    <button
                      id={`search-option-${item.id}`}
                      type="button"
                      role="option"
                      aria-selected={isHighlighted}
                      onClick={() => handleSelect(item)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition-colors ${
                        isHighlighted ? "bg-primary-soft text-primary" : "text-ink hover:bg-page"
                      }`}
                    >
                      <span
                        className={`flex size-9 shrink-0 items-center justify-center rounded-lg ${
                          isHighlighted ? "bg-white text-primary" : "bg-page text-muted"
                        }`}
                      >
                        <Icon className="size-4" strokeWidth={2} />
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">{item.title}</p>
                        {item.subtitle && (
                          <p className="truncate text-xs text-muted">{item.subtitle}</p>
                        )}
                      </div>

                      <span className="shrink-0 rounded-md bg-page px-2 py-0.5 text-[11px] font-medium text-muted">
                        {categoryLabels[item.category]}
                      </span>
                      <ArrowUpRight className="size-4 shrink-0 text-muted rtl:-scale-x-100" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}