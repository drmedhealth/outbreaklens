import type { Metadata } from "next";
import { Suspense } from "react";

import { WidgetFrame } from "./WidgetFrame";

export const metadata: Metadata = {
  title: "OutbreakLens widget",
  robots: { index: false, follow: false },
};

/** iframe embed route: just the web component, no site chrome. */
export default function WidgetPage() {
  return (
    <Suspense fallback={null}>
      <WidgetFrame />
    </Suspense>
  );
}
