"use client";

import { useId, useState, type CSSProperties } from "react";
import { useReducedMotion } from "@/src/hooks/useReducedMotion";

// Paths and translations use coordinates from the original 1024 x 1536 photo.
const silhouettes = [
  "M159 254 Q160 244 182 235 L480 131 Q508 121 536 133 L838 243 Q859 251 859 267 L860 292 Q851 307 824 318 L546 435 Q514 438 486 438 L179 312 L179 308 Q161 303 159 291Z",
  "M175 604 L499 474 Q507 471 519 477 L844 614 L844 628 L503 775 L175 617Z",
  "M149 953 L498 801 Q505 797 516 803 L873 966 L873 982 L500 1151 L149 974Z",
  "M177 1297 L505 1155 Q512 1151 520 1157 L844 1308 L844 1323 L491 1471 L177 1313Z",
];

const open = [14, 4, -3, -14];
const separation = [-37, -12, 12, 37];

const finish = [
  "contrast(1.06) brightness(1.09)",
  "contrast(1.08) brightness(1.12)",
  "contrast(1.06) brightness(1.08)",
  "contrast(1.04) brightness(1.06)",
];

const closed = [510, 183, -132, -472];

interface Props {
  interactive: boolean;
  charging?: boolean;
  duration?: number;
  startExploded?: boolean;
  spread?: number;
}

export default function SiliconBurst({
  interactive,
  charging = false,
  duration = 2.4,
  startExploded = true,
  spread = 1,
}: Props) {
  const [manual, setManual] = useState<boolean | null>(null);
  const reduceMotion = useReducedMotion();
  const expanded = manual ?? (startExploded && (!charging || reduceMotion));
  const unique = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const safeSpread = Math.min(1.35, Math.max(0.45, spread));
  const safeDuration = Math.min(3, Math.max(2, duration));

  const artwork = (
    <>
    <span className="silicon-routing" aria-hidden="true">
      <svg viewBox="0 0 1024 720">
        {/* Three lanes of the background bus, in the routing SVG's coordinates. */}
        {[
          ["translate(146 98)", "M0 0H82L112 30H242L285 -13H409", 0, 0],
          ["translate(100 272) scale(1 .85)", "M28 17H78L109 48H251L295 4H416", 28, 17],
          ["translate(50 586) scale(1.25 -1)", "M66 66H127L147 86H258L319 25H427", 66, 66],
          ["translate(590 449)", "M409 -13H285L242 30H112L82 0H0", 409, -13],
        ].map(([transform, path, x, y], index) => (
          <g key={index} transform={String(transform)} style={{ "--lane": index } as CSSProperties}>
            <path d={String(path)} pathLength="100" />
            <circle cx={x} cy={y} r="3.2" />
          </g>
        ))}
      </svg>
    </span>
    <svg className="silicon-package" viewBox="128 104 768 1408" aria-hidden="true">
      <defs>
        {silhouettes.map((path, i) => (
          <clipPath id={`${unique}-slice-${i}`} key={i}><path d={path} /></clipPath>
        ))}
      </defs>
      {[3, 2, 1, 0].map((i) => {
        const delay = (expanded ? i : 3 - i) * 0.065;
        const y = expanded ? open[i] + separation[i] * (safeSpread - 1) : closed[i];
        return (
          <g key={i} style={{
            "--assembled": `${closed[i]}px`,
            transform: `translateY(${y}px)`,
            transition: interactive && !reduceMotion
              ? `transform ${safeDuration - delay}s cubic-bezier(.23,.7,.16,1) ${delay}s`
              : "none",
          } as CSSProperties}>
            <g clipPath={`url(#${unique}-slice-${i})`}>
              <image href="/images/hero/silicon-processor.png" width="1024" height="1536" style={{ filter: finish[i] }} />
              <image href="/images/hero/silicon-etching.svg" width="1024" height="1536" />
            </g>
          </g>
        );
      })}
    </svg>
    </>
  );

  if (!interactive) {
    return <div className="silicon-processor" role="img" aria-label="Exploded view of four processor layers">{artwork}</div>;
  }

  return (
    <button type="button" className="silicon-processor" aria-label="Exploded processor view"
      aria-pressed={expanded} title={expanded ? "Assemble the processor" : "Separate the processor layers"}
      data-manual={manual !== null || undefined}
      onClick={() => setManual(!expanded)}>
      {artwork}
    </button>
  );
}
