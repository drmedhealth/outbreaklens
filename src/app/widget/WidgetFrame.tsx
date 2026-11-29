"use client";

import Script from "next/script";
import { useSearchParams } from "next/navigation";

import { parsePathogenList } from "@/lib/data/levels";
import { parsePlaceId } from "@/lib/data/model";

export function WidgetFrame() {
  const params = useSearchParams();
  const place = parsePlaceId(params.get("place"))?.id ?? "US";
  const pathogens = parsePathogenList(params.get("pathogens")).join(",");
  const raw = params.get("theme");
  const theme = raw === "light" || raw === "dark" ? raw : "auto";
  return (
    <div className="p-1.5" style={{ background: "transparent" }}>
      <style>{"html,body{background:transparent!important}"}</style>
      <Script src="/embed/outbreaklens.js" strategy="afterInteractive" />
      <outbreak-lens place={place} pathogens={pathogens} theme={theme} />
    </div>
  );
}
