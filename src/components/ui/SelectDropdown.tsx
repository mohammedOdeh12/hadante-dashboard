"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown, Search } from "lucide-react";

export interface SelectOption {
  value: string;
  label: string;
  subtitle?: string;
  dotClass?: string;
}

interface SelectDropdownProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  emptyText?: string;
  className?: string;
  triggerClassName?: string;
}

interface MenuCoords {
  top: number;
  left: number;
  width: number;
  openUpward: boolean;
}

export function SelectDropdown({
  value,
  options,
  onChange,
  placeholder = "Select...",
  disabled = false,
  searchable = false,
  searchPlaceholder = "Search...",
  emptyText = "No options found",
  className = "",
  triggerClassName = "",
}: SelectDropdownProps) {
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [coords, setCoords] = useState<MenuCoords | null>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter(
      (opt) =>
        opt.label.toLowerCase().includes(q) ||
        (opt.subtitle && opt.subtitle.toLowerCase().includes(q))
    );
  }, [options, search]);

  const updatePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < 250 && rect.top > 250;

    setCoords({
      top: openUpward ? rect.top - 6 : rect.bottom + 6,
      left: rect.left,
      width: rect.width,
      openUpward,
    });
  }, []);

  useEffect(() => {
    if (!open) return;

    updatePosition();
    if (searchable) {
      requestAnimationFrame(() => searchInputRef.current?.focus());
    }

    function handleClickOutside(e: MouseEvent) {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setOpen(false);
        setSearch("");
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        setOpen(false);
        setSearch("");
      }
    }

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, searchable, updatePosition]);

  function handleSelect(val: string) {
    onChange(val);
    setOpen(false);
    setSearch("");
  }

  return (
    <div className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (disabled) return;
          setOpen((prev) => {
            const next = !prev;
            if (!next) setSearch("");
            return next;
          });
        }}
        className={`flex h-11 w-full items-center justify-between gap-2 rounded-xl border px-3.5 text-start text-sm font-medium transition-all outline-none disabled:cursor-not-allowed disabled:opacity-60 ${
          open
            ? "border-primary bg-white ring-2 ring-primary/15"
            : "border-line bg-page hover:border-primary/40 hover:bg-white"
        } ${triggerClassName}`}
      >
        <span className="flex min-w-0 items-center gap-2.5 truncate">
          {selectedOption?.dotClass && (
            <span className={`size-2.5 shrink-0 rounded-full ${selectedOption.dotClass}`} />
          )}
          <span className={`truncate ${selectedOption ? "text-ink" : "text-muted"}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </span>

        <ChevronDown
          className={`size-4 shrink-0 text-muted transition-transform duration-200 ${
            open ? "rotate-180 text-primary" : ""
          }`}
        />
      </button>

      {open &&
        coords &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={menuRef}
            role="listbox"
            style={{
              position: "fixed",
              top: coords.top,
              left: coords.left,
              width: coords.width,
              transform: coords.openUpward ? "translateY(-100%)" : undefined,
            }}
            className="z-[200] overflow-hidden rounded-2xl border border-line bg-white shadow-xl"
          >
            {searchable && (
              <div className="border-b border-line p-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute inset-y-0 inset-s-3 my-auto size-4 text-muted" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder={searchPlaceholder}
                    className="h-9 w-full rounded-lg border border-line bg-page ps-9 pe-3 text-xs outline-none focus:border-primary focus:bg-white"
                  />
                </div>
              </div>
            )}

            <ul className="max-h-60 overflow-y-auto p-1.5 space-y-0.5">
              {filteredOptions.length === 0 ? (
                <li className="px-3 py-4 text-center text-xs text-muted">{emptyText}</li>
              ) : (
                filteredOptions.map((opt) => {
                  const isSelected = opt.value === value;
                  return (
                    <li key={opt.value} role="option" aria-selected={isSelected}>
                      <button
                        type="button"
                        onClick={() => handleSelect(opt.value)}
                        className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-start text-sm transition-colors ${
                          isSelected
                            ? "bg-primary-soft font-bold text-primary"
                            : "font-medium text-ink hover:bg-page"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {opt.dotClass && (
                            <span className={`size-2.5 shrink-0 rounded-full ${opt.dotClass}`} />
                          )}
                          <div className="min-w-0">
                            <p className="truncate">{opt.label}</p>
                            {opt.subtitle && (
                              <p className="truncate text-xs font-normal text-muted" dir="ltr">
                                {opt.subtitle}
                              </p>
                            )}
                          </div>
                        </div>

                        {isSelected && <Check className="size-4 shrink-0 text-primary" />}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>,
          document.body
        )}
    </div>
  );
}