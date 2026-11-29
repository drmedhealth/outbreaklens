import Link from "next/link";

import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SiteProviders } from "@/components/providers/SiteProviders";

export default function NotFound() {
  return (
    <SiteProviders>
      <div className="flex min-h-dvh flex-col">
        <Header />
        <main id="main" className="relative flex-1 overflow-hidden">
          <div aria-hidden className="dot-layer absolute inset-0 text-line/30" />
          <div className="container-page relative flex flex-col items-start py-24">
            <p className="font-mono text-sm font-bold text-pop">404</p>
            <h1 className="mt-3 text-5xl tracking-tight sm:text-6xl">
              This page went <span className="mark-sun">down the drain</span>
            </h1>
            <p className="mt-4 max-w-xl text-lg text-muted">
              We couldn&apos;t find that page. The data are still flowing, though.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/" className="btn btn-primary">
                Go home
              </Link>
              <Link href="/explore" className="btn btn-outline">
                Explore the map
              </Link>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    </SiteProviders>
  );
}
