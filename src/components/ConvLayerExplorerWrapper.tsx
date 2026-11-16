"use client";

import dynamic from "next/dynamic";

const ConvLayerExplorerInner = dynamic(
  () => import("./ConvLayerExplorer").then((mod) => mod.ConvLayerExplorer),
  {
    ssr: false,
    loading: () => (
      <div className="w-full p-8 rounded-[var(--radius-panel)] bg-surface border border-border flex items-center justify-center min-h-[360px]">
        <div className="flex flex-col items-center gap-2">
          <span className="font-mono text-xs text-accent">04 cnn convolution</span>
          <span className="font-mono text-xs text-muted">
            Loading interactive 2D convolution workbench...
          </span>
        </div>
      </div>
    ),
  }
);

export function ConvLayerExplorer() {
  return <ConvLayerExplorerInner />;
}
