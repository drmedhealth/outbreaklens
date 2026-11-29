"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Heart, Menu, Settings, Star, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { SITE } from "@/lib/config/site";
import { cn } from "@/lib/utils/format";

import { GithubMark } from "./GithubMark";
import { Logo } from "./Logo";
import { ThemeToggle } from "./ThemeToggle";

export const NAV = [
  { href: "/explore", label: "Explore" },
  { href: "/compare", label: "Compare" },
  { href: "/embed", label: "Embed" },
  { href: "/about-data", label: "About the data" },
] as const;

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header
      className={cn(
        "sticky top-0 z-40 border-b bg-canvas/95 transition-[border-color,box-shadow] duration-300 supports-[backdrop-filter]:bg-canvas/85 supports-[backdrop-filter]:backdrop-blur",
        scrolled ? "border-line/30 shadow-soft" : "border-transparent",
      )}
    >
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-full focus:bg-sun focus:px-4 focus:py-2 focus:font-bold focus:text-sun-ink"
      >
        Skip to content
      </a>
      <div className="container-page flex h-16 items-center gap-3">
        <Link href="/" className="shrink-0 rounded-xl" aria-label="OutbreakLens home">
          <Logo />
        </Link>

        <nav aria-label="Main" className="ml-4 hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(pathname, item.href) ? "page" : undefined}
              className={cn(
                "relative rounded-full px-3.5 py-2 text-[0.92rem] font-semibold text-muted transition-colors hover:text-ink",
                isActive(pathname, item.href) && "text-ink",
              )}
            >
              {item.label}
              {isActive(pathname, item.href) && (
                <motion.span
                  layoutId="nav-underline"
                  className="absolute inset-x-3 -bottom-0.5 h-[3px] rounded-full bg-pop"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              )}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <Link href="/support" className="btn btn-sun btn-sm hidden sm:inline-flex">
            <Heart aria-hidden className="size-4" /> Support
          </Link>
          <a
            href={SITE.repoUrl}
            target="_blank"
            rel="noreferrer"
            className="btn btn-outline btn-sm hidden md:inline-flex"
          >
            <GithubMark className="size-4" />
            <Star aria-hidden className="size-3.5 fill-sun text-sun-ink" />
            Star on GitHub
          </a>
          <ThemeToggle />
          <Link
            href="/settings"
            className="btn btn-ghost btn-sm hidden size-10 rounded-full !p-0 sm:inline-flex"
            aria-label="AI settings"
            title="AI settings"
          >
            <Settings aria-hidden className="size-[18px]" />
          </Link>
          <button
            type="button"
            className="btn btn-ghost btn-sm size-10 rounded-full !p-0 lg:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav
            id="mobile-nav"
            aria-label="Mobile"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="border-t border-line/25 bg-surface lg:hidden"
          >
            <ul className="container-page flex flex-col gap-1 py-3">
              {[...NAV, { href: "/settings", label: "AI settings" }].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={isActive(pathname, item.href) ? "page" : undefined}
                    className="block rounded-2xl px-4 py-3 font-display font-bold text-ink hover:bg-surface-2 aria-[current=page]:bg-sky-soft aria-[current=page]:text-primary"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
              <li className="mt-2 flex flex-wrap gap-2 px-2">
                <Link href="/support" onClick={() => setOpen(false)} className="btn btn-sun btn-sm">
                  <Heart aria-hidden className="size-4" /> Support
                </Link>
                <a
                  href={SITE.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  <GithubMark className="size-4" /> Star on GitHub
                </a>
              </li>
            </ul>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
