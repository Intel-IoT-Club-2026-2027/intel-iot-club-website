"use client";

import dynamic from "next/dynamic";

const PacketInspectorInner = dynamic(
  () => import("./PacketInspector").then((mod) => mod.PacketInspector),
  {
    ssr: false,
    loading: () => (
      <div className="w-full p-8 rounded-[var(--radius-panel)] bg-surface border border-border flex items-center justify-center min-h-[360px]">
        <div className="flex flex-col items-center gap-2">
          <span className="font-mono text-xs text-accent">03 protocol inspection</span>
          <span className="font-mono text-xs text-muted">
            Loading interactive packet inspector...
          </span>
        </div>
      </div>
    ),
  }
);

export function PacketInspector() {
  return <PacketInspectorInner />;
}
