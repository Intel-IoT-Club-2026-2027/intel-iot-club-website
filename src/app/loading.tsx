/**
 * loading.tsx — Global loading state
 * Next.js automatically wraps the nearest route segment in <Suspense>
 * and shows this component while the page is streaming.
 */
export default function Loading() {
  return (
    <div
      role="status"
      aria-label="Loading"
      className="flex flex-col items-center justify-center min-h-[100dvh] gap-6"
    >
      {/* Spinner ring */}
      <div
        className="w-10 h-10 rounded-full border-[3px] border-border border-t-accent"
        style={{ animation: "loading-spin 0.8s linear infinite" }}
      />

      {/* Pulsing label */}
      <span
        className="text-sm text-muted"
        style={{
          fontFamily: "var(--font-body)",
          animation: "loading-pulse 1.6s ease-in-out infinite",
        }}
      >
        Loading…
      </span>

      {/* Scoped keyframes — no globals.css changes needed */}
      <style>{`
        @keyframes loading-spin {
          to { transform: rotate(360deg); }
        }
        @keyframes loading-pulse {
          0%, 100% { opacity: 1; }
          50%      { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}
