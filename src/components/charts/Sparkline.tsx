"use client";

import { motion, useReducedMotion } from "framer-motion";

/** Tiny decorative trend line; the surrounding card always states the numbers in text. */
export function Sparkline({
  values,
  color = "rgb(var(--c-primary))",
  width = 120,
  height = 36,
  className,
}: {
  values: readonly (number | null)[];
  color?: string;
  width?: number;
  height?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const nums = values.filter((v): v is number => v != null);
  if (nums.length < 2)
    return <svg aria-hidden width={width} height={height} className={className} />;
  const max = Math.max(...nums, 0.0001);
  const min = Math.min(...nums, 0);
  const span = max - min || 1;
  const step = width / Math.max(values.length - 1, 1);
  let d = "";
  values.forEach((v, i) => {
    if (v == null) return;
    const px = i * step;
    const py = height - 3 - ((v - min) / span) * (height - 6);
    d += `${d ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`;
  });
  const lastIdx = values.map((v) => v != null).lastIndexOf(true);
  const last = values[lastIdx];
  return (
    <svg
      aria-hidden
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className={className}
    >
      <motion.path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduce ? false : { pathLength: 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
      />
      {last != null && (
        <circle
          cx={lastIdx * step}
          cy={height - 3 - ((last - min) / span) * (height - 6)}
          r={3}
          fill={color}
        />
      )}
    </svg>
  );
}
