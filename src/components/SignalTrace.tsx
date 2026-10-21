/* Decorative SVG: CSS draws once; reduced motion shows the final trace immediately. */
const TRACE_PATH =
  "M0 40 L60 40 L80 38 L100 40 " +
  "L130 40 L145 20 L155 58 L165 12 L175 52 L185 28 L195 48 " +
  "L205 35 L215 42 L225 38 L235 44 " +
  "L260 40 L290 40 L330 39 L380 40 L440 40";

export function SignalTrace() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 440 80"
      preserveAspectRatio="none"
      className="w-full h-16 block overflow-visible"
    >
      <path
        d={TRACE_PATH}
        pathLength={1}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="signal-trace"
      />
    </svg>
  );
}
