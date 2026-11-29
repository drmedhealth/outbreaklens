import type { ReactNode } from "react";

import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { SiteProviders } from "@/components/providers/SiteProviders";

export default function SiteLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <SiteProviders>
      <div className="flex min-h-dvh flex-col">
        <Header />
        <main id="main" className="flex-1">
          {children}
        </main>
        <Footer />
      </div>
    </SiteProviders>
  );
}
