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
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: "100dvh",
        gap: "1.5rem",
      }}
    >
      {/* Spinner ring */}
      <div
        style={{
          width: 40,
          height: 40,
          borderRadius: "50%",
          border: "3px solid var(--border)",
          borderTopColor: "var(--accent)",
          animation: "loading-spin 0.8s linear infinite",
        }}
      />

      {/* Pulsing label */}
      <span
        style={{
          fontFamily: "var(--font-body)",
          fontSize: "var(--text-sm)",
          color: "var(--muted)",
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
