"use client";

import dynamic from "next/dynamic";

const EdgeModelEstimatorInner = dynamic(
  () => import("./EdgeModelEstimator").then((mod) => mod.EdgeModelEstimator),
  {
    ssr: false,
    loading: () => (
      <div className="w-full p-8 rounded-[var(--radius-panel)] bg-surface border border-border flex items-center justify-center min-h-[360px]">
        <div className="flex flex-col items-center gap-2">
          <span className="font-mono text-xs text-accent">03 edge tinyml</span>
          <span className="font-mono text-xs text-muted">
            Loading edge model estimator...
          </span>
        </div>
      </div>
    ),
  }
);

export function EdgeModelEstimator() {
  return <EdgeModelEstimatorInner />;
}
