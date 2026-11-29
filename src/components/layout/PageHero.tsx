import type { ReactNode } from "react";

/** Navy poster band at the top of inner pages. */
export function PageHero({
  eyebrow,
  title,
  children,
  aside,
}: {
  eyebrow: string;
  title: ReactNode;
  children?: ReactNode;
  aside?: ReactNode;
}) {
  return (
    <section className="relative overflow-hidden bg-navy-deep text-on-navy">
      <div aria-hidden className="dot-layer absolute inset-0 text-on-navy/[0.08]" />
      <div
        aria-hidden
        className="absolute -top-28 -right-24 size-80 rounded-full bg-electric/30 motion-safe:animate-bob-slow"
      />
      <div
        aria-hidden
        className="absolute right-[16%] -bottom-10 hidden size-24 rotate-12 rounded-3xl bg-pop/25 motion-safe:animate-bob sm:block"
      />
      <div className="container-page page-enter relative flex flex-col gap-8 py-12 sm:py-16 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          <p className="inline-flex items-center gap-2 rounded-full bg-on-navy/10 px-3 py-1 text-xs font-bold tracking-[0.14em] text-sun uppercase">
            <span aria-hidden className="size-1.5 rounded-full bg-sun" />
            {eyebrow}
          </p>
          <h1 className="mt-4 text-[2.2rem] leading-[1.05] tracking-[-0.035em] sm:text-5xl">
            {title}
          </h1>
          {children && (
            <div className="mt-4 max-w-2xl text-base leading-relaxed text-on-navy/80 sm:text-lg">
              {children}
            </div>
          )}
        </div>
        {aside}
      </div>
    </section>
  );
}
