"use client";

import { MapPin, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useMemo, useState } from "react";

import { STATES } from "@/lib/data/states";
import { cn } from "@/lib/utils/format";

interface Option {
  id: string;
  label: string;
  hint: string;
  href: string;
}

const OPTIONS: readonly Option[] = [
  { id: "US", label: "United States", hint: "National", href: "/explore" },
  ...STATES.map((s) => ({
    id: s.code,
    label: s.name,
    hint: s.code,
    href: `/state/${s.code.toLowerCase()}`,
  })),
];

/** Accessible combobox (ARIA 1.2 pattern) that jumps to a state page. */
export function PlaceSearch({
  className,
  tone = "light",
  placeholder = "Search a state, e.g. California",
  onPick,
}: {
  className?: string;
  tone?: "light" | "navy";
  placeholder?: string;
  /** Override navigation (used by the compare and embed pickers). */
  onPick?: (id: string, label: string) => void;
}) {
  const router = useRouter();
  const uid = useId().replace(/:/g, "");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return OPTIONS.slice(0, 8);
    return OPTIONS.filter(
      (o) => o.label.toLowerCase().includes(q) || o.hint.toLowerCase() === q,
    ).slice(0, 8);
  }, [query]);

  const choose = (option: Option | undefined) => {
    if (!option) return;
    setOpen(false);
    setQuery(onPick ? "" : option.label);
    if (onPick) onPick(option.id, option.label);
    else router.push(option.href);
  };

  return (
    <div className={cn("relative", className)}>
      <label htmlFor={`${uid}-input`} className="sr-only">
        Search for a place
      </label>
      <div className="relative">
        <Search
          aria-hidden
          className={cn(
            "pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2",
            tone === "navy" ? "text-navy" : "text-muted",
          )}
        />
        <input
          id={`${uid}-input`}
          role="combobox"
          aria-expanded={open && results.length > 0}
          aria-controls={`${uid}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && results[active] ? `${uid}-opt-${active}` : undefined}
          autoComplete="off"
          spellCheck={false}
          value={query}
          placeholder={placeholder}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setOpen(true);
              setActive((i) => Math.min(results.length - 1, i + 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((i) => Math.max(0, i - 1));
            } else if (e.key === "Enter") {
              e.preventDefault();
              choose(results[active]);
            } else if (e.key === "Escape") {
              setOpen(false);
            }
          }}
          className={cn(
            "input h-14 !rounded-full !pr-5 !pl-12 text-base",
            tone === "navy" && "!border-2 !border-navy-deep shadow-sticker-sun",
          )}
        />
      </div>
      {open && results.length > 0 && (
        <ul
          id={`${uid}-list`}
          role="listbox"
          aria-label="Places"
          className="absolute inset-x-0 top-[calc(100%+8px)] z-30 max-h-80 overflow-auto rounded-3xl border border-line/30 bg-surface p-1.5 text-ink shadow-lift"
        >
          {results.map((o, i) => (
            <li
              key={o.id}
              id={`${uid}-opt-${i}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                choose(o);
              }}
              onMouseEnter={() => setActive(i)}
              className={cn(
                "flex cursor-pointer items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5",
                i === active && "bg-sky-soft",
              )}
            >
              <span className="flex items-center gap-2.5 font-semibold">
                <MapPin aria-hidden className="size-4 text-primary" />
                {o.label}
              </span>
              <span className="font-mono text-xs text-muted">{o.hint}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
