import { cn } from "@/lib/utils/format";

/** Lens mark: a navy lens with a sunshine wastewater wave and a pink data point. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn("size-9", className)} aria-hidden focusable="false">
      <rect x="1" y="1" width="38" height="38" rx="12" fill="rgb(var(--c-navy))" />
      <circle cx="18" cy="18" r="10.5" fill="none" stroke="rgb(var(--c-on-navy))" strokeWidth="3" />
      <path
        d="M9.5 19.5c2.2-2.6 4.3-2.6 6.4 0s4.3 2.6 6.4 0 4.3-2.6 4.3-2.6"
        fill="none"
        stroke="rgb(var(--c-sun))"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path d="m26 26 7 7" stroke="rgb(var(--c-on-navy))" strokeWidth="3.4" strokeLinecap="round" />
      <circle cx="31" cy="9" r="3.4" fill="rgb(var(--c-pop))" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="font-display text-[1.15rem] font-extrabold tracking-tight text-ink">
        Outbreak<span className="text-primary">Lens</span>
      </span>
    </span>
  );
}
