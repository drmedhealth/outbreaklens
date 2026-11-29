"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useId, useMemo, useState } from "react";

import { Skeleton } from "@/components/ui/States";
import { useStateCounties } from "@/hooks/useCdcData";
import { countyLabel } from "@/lib/data/model";

export function CountyPicker({ stateCode }: { stateCode: string }) {
  const { state, retry } = useStateCounties(stateCode);
  const [filter, setFilter] = useState("");
  const uid = useId();
  const counties = useMemo(() => {
    if (state.status !== "ready") return [];
    const q = filter.trim().toLowerCase();
    return q ? state.data.filter((c) => c.toLowerCase().includes(q)) : state.data;
  }, [state, filter]);

  if (state.status === "loading") {
    return (
      <div className="mt-3 flex flex-wrap gap-2">
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-8 w-24 rounded-full" />
        ))}
      </div>
    );
  }
  if (state.status === "error") {
    return (
      <p className="mt-3 text-sm text-muted">
        County list unavailable.{" "}
        <button type="button" className="link" onClick={retry}>
          Retry
        </button>
      </p>
    );
  }
  if (state.data.length === 0) {
    return (
      <p className="mt-3 text-sm text-muted">
        No county has a reporting wastewater site right now.
      </p>
    );
  }
  return (
    <div className="mt-3">
      <label htmlFor={uid} className="sr-only">
        Filter counties
      </label>
      <input
        id={uid}
        className="input !py-2 text-sm"
        placeholder={`Filter ${state.data.length} counties`}
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />
      <ul className="relative mt-3 flex max-h-56 flex-wrap gap-2 overflow-auto p-0.5">
        {counties.map((c) => (
          <li key={c}>
            <Link
              href={`/county/?state=${stateCode}&name=${encodeURIComponent(c)}`}
              className="chip group !text-[0.82rem]"
            >
              {countyLabel(c)}
              <ArrowRight
                aria-hidden
                className="size-3 opacity-50 transition-transform group-hover:translate-x-0.5"
              />
            </Link>
          </li>
        ))}
        {counties.length === 0 && <li className="text-sm text-muted">No match.</li>}
      </ul>
    </div>
  );
}
