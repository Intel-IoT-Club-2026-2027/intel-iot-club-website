"use client";

import React, {
  useState,
  useMemo,
  useCallback,
  useRef,
  useId,
} from "react";
import pidModels from "@/content/pid-models.json";
import { CopyButton } from "@/src/components/CopyButton";

/* ── Types ───────────────────────────────────────────────────────────────── */

type PlantType = "first-order-delay" | "thermal-lag" | "second-order-oscillator";

interface PidGains {
  kp: number;
  ki: number;
  kd: number;
}

interface PidModel {
  id: string;
  name: string;
  plantType: PlantType;
  unit: string;
  targetSetpoint: number;
  timeConstantTau: number;
  systemGainK: number;
  defaultGains: PidGains;
  description: string;
}

interface SimPoint {
  t: number;
  y: number;
  r: number;
  e: number;
  u: number;
}

interface PerfMetrics {
  riseTime: number | null;
  settlingTime: number | null;
  peakOvershoot: number | null;
  steadyStateError: number | null;
  stability: "stable" | "underdamped" | "unstable";
}

interface TooltipData {
  x: number;
  y: number;
  point: SimPoint;
}

/* ── Constants ───────────────────────────────────────────────────────────── */

const MODELS = pidModels as PidModel[];
const SIM_DURATION = 5;
const DT = 0.01;
const ANTIWINDUP_LIMIT = 100;
const CHART_W = 720;
const CHART_H = 280;
const CHART_PAD = { top: 20, right: 20, bottom: 40, left: 64 };
const INNER_W = CHART_W - CHART_PAD.left - CHART_PAD.right;
const INNER_H = CHART_H - CHART_PAD.top - CHART_PAD.bottom;

/* ── PID Euler Simulation ────────────────────────────────────────────────── */

function runSimulation(
  model: PidModel,
  gains: PidGains,
  antiWindup: boolean
): SimPoint[] {
  const { kp, ki, kd } = gains;
  const { targetSetpoint: r, timeConstantTau: tau, systemGainK: K, plantType } = model;
  const steps = Math.round(SIM_DURATION / DT) + 1;
  const points: SimPoint[] = new Array(steps);

  let y = 0;
  let integral = 0;
  let prevError = 0;
  let yDot = 0;

  for (let i = 0; i < steps; i++) {
    const t = i * DT;
    const error = r - y;

    const newIntegral = integral + error * DT;
    if (antiWindup) {
      integral = Math.max(-ANTIWINDUP_LIMIT, Math.min(ANTIWINDUP_LIMIT, newIntegral));
    } else {
      integral = newIntegral;
    }

    const derivative = i === 0 ? 0 : (error - prevError) / DT;
    const u = kp * error + ki * integral + kd * derivative;
    prevError = error;

    if (plantType === "second-order-oscillator") {
      const yDotDot = (K * u - 2 * yDot * tau - y) / (tau * tau);
      yDot = yDot + yDotDot * DT;
      y = y + yDot * DT;
    } else {
      y = y + ((K * u - y) / tau) * DT;
    }

    y = Math.max(-r * 5, Math.min(r * 8, y));
    points[i] = { t, y, r, e: error, u };
  }

  return points;
}

/* ── Performance Metrics ─────────────────────────────────────────────────── */

function computeMetrics(points: SimPoint[], setpoint: number): PerfMetrics {
  if (points.length === 0) {
    return { riseTime: null, settlingTime: null, peakOvershoot: null, steadyStateError: null, stability: "stable" };
  }

  const pct10 = setpoint * 0.1;
  const pct90 = setpoint * 0.9;
  const band2 = setpoint * 0.02;
  const lastIdx = points.length - 1;

  let t10: number | null = null;
  let t90: number | null = null;
  for (const p of points) {
    if (t10 === null && p.y >= pct10) t10 = p.t;
    if (t90 === null && p.y >= pct90) t90 = p.t;
    if (t10 !== null && t90 !== null) break;
  }
  const riseTime = t10 !== null && t90 !== null ? t90 - t10 : null;

  let settlingTime: number | null = null;
  for (let i = lastIdx; i >= 0; i--) {
    if (Math.abs(points[i].y - setpoint) > band2) {
      settlingTime = points[Math.min(i + 1, lastIdx)].t;
      break;
    }
  }
  if (settlingTime === null) settlingTime = 0;

  const peakY = Math.max(...points.map((p) => p.y));
  const peakOvershoot = peakY > setpoint ? ((peakY - setpoint) / setpoint) * 100 : 0;

  const finalY = points[lastIdx].y;
  const steadyStateError = setpoint !== 0 ? Math.abs((setpoint - finalY) / setpoint) * 100 : 0;

  const maxY = Math.max(...points.map((p) => Math.abs(p.y)));
  let stability: PerfMetrics["stability"] = "stable";
  if (maxY > setpoint * 5) {
    stability = "unstable";
  } else if (peakOvershoot > 5) {
    stability = "underdamped";
  }

  return { riseTime, settlingTime, peakOvershoot, steadyStateError, stability };
}

/* ── C Code Generator ────────────────────────────────────────────────────── */

function generateCCode(model: PidModel, gains: PidGains, antiWindup: boolean): string {
  const { kp, ki, kd } = gains;
  const windup = antiWindup ? `${ANTIWINDUP_LIMIT}.0f` : "INFINITY";
  const unitFn = model.unit.replace(/[^a-zA-Z0-9]/g, "_").toLowerCase();
  return `/**
 * PID Controller -- ${model.name}
 * Plant: ${model.plantType} | Unit: ${model.unit}
 * ${model.description}
 *
 * Gains: Kp=${kp.toFixed(4)}f  Ki=${ki.toFixed(4)}f  Kd=${kd.toFixed(4)}f
 * Anti-windup clamp: ${antiWindup ? `+-${ANTIWINDUP_LIMIT}` : "disabled"}
 */

#include <math.h>
#include <float.h>

typedef struct {
    float kp;
    float ki;
    float kd;
    float integral;
    float prev_error;
    float windup_limit;
    float setpoint;
} pid_controller_t;

static pid_controller_t g_pid = {
    .kp            = ${kp.toFixed(4)}f,
    .ki            = ${ki.toFixed(4)}f,
    .kd            = ${kd.toFixed(4)}f,
    .integral      = 0.0f,
    .prev_error    = 0.0f,
    .windup_limit  = ${windup},
    .setpoint      = ${model.targetSetpoint.toFixed(2)}f,
};

/**
 * @brief  Compute PID output for one discrete-time step.
 * @param  pid       Pointer to controller state structure.
 * @param  setpoint  Desired process value.
 * @param  measured  Current measured process value.
 * @param  dt        Elapsed time since last call (seconds).
 * @return Control output u(t).
 */
float pid_compute(pid_controller_t *pid, float setpoint, float measured, float dt) {
    float error      = setpoint - measured;

    /* Integral with anti-windup clamping */
    pid->integral += error * dt;
    if (pid->integral >  pid->windup_limit) pid->integral =  pid->windup_limit;
    if (pid->integral < -pid->windup_limit) pid->integral = -pid->windup_limit;

    /* Derivative on error */
    float derivative = (error - pid->prev_error) / dt;
    pid->prev_error  = error;

    return pid->kp * error
         + pid->ki * pid->integral
         + pid->kd * derivative;
}

/* -- Example usage (bare-metal ISR, 10 ms period) -- */
void control_loop_10ms(void) {
    const float DT   = 0.010f;
    float measured   = read_sensor_${unitFn}();
    float output     = pid_compute(&g_pid, g_pid.setpoint, measured, DT);
    apply_actuator(output);
}
`;
}

/* ── SVG Chart ───────────────────────────────────────────────────────────── */

interface ChartProps {
  points: SimPoint[];
  model: PidModel;
  onHover: (d: TooltipData | null) => void;
}

function StepResponseChart({ points, model, onHover }: ChartProps) {
  const svgRef = useRef<SVGSVGElement>(null);

  const { minY, maxY } = useMemo(() => {
    if (points.length === 0) return { minY: 0, maxY: model.targetSetpoint * 1.2 };
    const ys = points.map((p) => p.y);
    const rawMin = Math.min(0, ...ys);
    const rawMax = Math.max(model.targetSetpoint * 1.15, ...ys);
    const pad = (rawMax - rawMin) * 0.05 || 1;
    return { minY: rawMin - pad, maxY: rawMax + pad };
  }, [points, model.targetSetpoint]);

  const toX = useCallback(
    (t: number) => CHART_PAD.left + (t / SIM_DURATION) * INNER_W,
    []
  );

  const toY = useCallback(
    (val: number) => CHART_PAD.top + INNER_H - ((val - minY) / (maxY - minY)) * INNER_H,
    [minY, maxY]
  );

  const setpointY = toY(model.targetSetpoint);
  const band2Top = toY(model.targetSetpoint * 1.02);
  const band2Bot = toY(model.targetSetpoint * 0.98);

  const outputPath = useMemo(() => {
    if (points.length === 0) return "";
    const coords = points.map((p) => `${toX(p.t).toFixed(1)},${toY(p.y).toFixed(1)}`);
    return `M ${coords.join(" L ")}`;
  }, [points, toX, toY]);

  const xTicks = [0, 1, 2, 3, 4, 5];
  const yTickCount = 5;
  const yTicks = Array.from({ length: yTickCount + 1 }, (_, i) => {
    return minY + ((maxY - minY) * i) / yTickCount;
  });

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const svgX = ((e.clientX - rect.left) / rect.width) * CHART_W;
      const chartX = svgX - CHART_PAD.left;
      if (chartX < 0 || chartX > INNER_W) {
        onHover(null);
        return;
      }
      const t = (chartX / INNER_W) * SIM_DURATION;
      const idx = Math.min(Math.round(t / DT), points.length - 1);
      const pt = points[idx];
      if (!pt) { onHover(null); return; }
      onHover({ x: toX(pt.t), y: toY(pt.y), point: pt });
    },
    [points, toX, toY, onHover]
  );

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${CHART_W} ${CHART_H}`}
      aria-label="PID step response chart"
      role="img"
      className="w-full h-auto"
      style={{ background: "var(--surface)", borderRadius: "var(--radius-panel)" }}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => onHover(null)}
    >
      {/* settling band */}
      <rect
        x={CHART_PAD.left}
        y={Math.min(band2Top, band2Bot)}
        width={INNER_W}
        height={Math.abs(band2Bot - band2Top)}
        fill="var(--accent-dim)"
        opacity="0.35"
      />
      {/* grid */}
      {yTicks.map((v, i) => (
        <line key={i} x1={CHART_PAD.left} y1={toY(v)} x2={CHART_PAD.left + INNER_W} y2={toY(v)} stroke="var(--border)" strokeWidth="1" />
      ))}
      {xTicks.map((t) => (
        <line key={t} x1={toX(t)} y1={CHART_PAD.top} x2={toX(t)} y2={CHART_PAD.top + INNER_H} stroke="var(--border)" strokeWidth="1" />
      ))}
      {/* setpoint */}
      <line x1={CHART_PAD.left} y1={setpointY} x2={CHART_PAD.left + INNER_W} y2={setpointY} stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="6 4" />
      {/* output curve */}
      {outputPath && (
        <path d={outputPath} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      )}
      {/* x labels */}
      {xTicks.map((t) => (
        <text key={t} x={toX(t)} y={CHART_PAD.top + INNER_H + 18} textAnchor="middle" fill="var(--muted)" fontSize="11" fontFamily="var(--font-body)">{t}s</text>
      ))}
      {/* y labels */}
      {yTicks.map((v, i) => (
        <text key={i} x={CHART_PAD.left - 8} y={toY(v) + 4} textAnchor="end" fill="var(--muted)" fontSize="11" fontFamily="var(--font-body)">
          {v >= 1000 ? `${(v / 1000).toFixed(1)}k` : v >= 100 ? Math.round(v).toString() : v.toFixed(1)}
        </text>
      ))}
      {/* axis labels */}
      <text x={CHART_PAD.left + INNER_W / 2} y={CHART_H - 2} textAnchor="middle" fill="var(--muted)" fontSize="11" fontFamily="var(--font-body)">Time (seconds)</text>
      <text x={12} y={CHART_PAD.top + INNER_H / 2} textAnchor="middle" fill="var(--muted)" fontSize="11" fontFamily="var(--font-body)" transform={`rotate(-90, 12, ${CHART_PAD.top + INNER_H / 2})`}>{model.unit}</text>
    </svg>
  );
}

/* ── Slider ──────────────────────────────────────────────────────────────── */

interface SliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
}

function GainSlider({ id, label, value, min, max, step, onChange }: SliderProps) {
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)", position: "relative" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <label htmlFor={id} style={{ fontSize: "11px", fontFamily: "var(--font-body)", fontVariant: "monospace", color: "var(--muted)" }}>
          {label}
        </label>
        <span aria-live="polite" style={{ fontSize: "11px", fontFamily: "monospace", color: "var(--accent)", fontVariant: "tabular-nums" }}>
          {value.toFixed(3)}
        </span>
      </div>
      <div style={{ position: "relative", height: "6px", borderRadius: "3px", background: "var(--border)" }}>
        <div style={{ position: "absolute", top: 0, left: 0, height: "100%", borderRadius: "3px", width: `${pct}%`, background: "var(--accent)" }} />
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        aria-label={label}
        style={{
          position: "absolute",
          top: "18px",
          left: 0,
          width: "100%",
          height: "24px",
          opacity: 0,
          cursor: "pointer",
          margin: 0,
        }}
      />
    </div>
  );
}

/* ── Toggle Switch ───────────────────────────────────────────────────────── */

interface ToggleProps {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}

function Toggle({ id, checked, onChange, label }: ToggleProps) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
      <button
        type="button"
        role="switch"
        id={id}
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        style={{
          position: "relative",
          display: "inline-block",
          width: "32px",
          height: "18px",
          borderRadius: "9px",
          background: checked ? "var(--accent)" : "var(--border)",
          border: "none",
          cursor: "pointer",
          padding: 0,
          transition: "background var(--dur-fast)",
          flexShrink: 0,
        }}
      >
        <span
          style={{
            position: "absolute",
            top: "2px",
            left: checked ? "16px" : "2px",
            width: "14px",
            height: "14px",
            borderRadius: "50%",
            background: "var(--ink)",
            transition: "left var(--dur-fast)",
          }}
        />
      </button>
      <label htmlFor={id} style={{ fontSize: "11px", fontFamily: "var(--font-body)", color: "var(--muted)", cursor: "pointer" }}>
        {label}
      </label>
    </div>
  );
}

/* ── Stability Badge ─────────────────────────────────────────────────────── */

function StabilityBadge({ stability }: { stability: PerfMetrics["stability"] }) {
  const map = {
    stable: { color: "var(--status-safe)", label: "STABLE & DAMPED" },
    underdamped: { color: "var(--status-warning)", label: "UNDERDAMPED (Oscillatory)" },
    unstable: { color: "var(--status-danger)", label: "UNSTABLE (Divergent)" },
  };
  const { color, label } = map[stability];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "6px",
        padding: "2px 8px",
        border: `1px solid ${color}`,
        borderRadius: "var(--radius-control)",
        color,
        fontSize: "11px",
        fontFamily: "monospace",
      }}
    >
      <svg aria-hidden="true" viewBox="0 0 8 8" width="8" height="8" fill={color}>
        <circle cx="4" cy="4" r="4" />
      </svg>
      {label}
    </span>
  );
}

/* ── Metric Cell ─────────────────────────────────────────────────────────── */

function MetricCell({ label, value }: { label: string; value: string }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "2px",
        padding: "var(--space-3)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-panel)",
      }}
    >
      <span style={{ fontSize: "11px", fontFamily: "monospace", color: "var(--muted)" }}>{label}</span>
      <span style={{ fontSize: "13px", fontFamily: "monospace", color: "var(--ink)", fontVariant: "tabular-nums" }}>{value}</span>
    </div>
  );
}

/* ── Main Component ──────────────────────────────────────────────────────── */

export function PidTuningStudio() {
  const uid = useId();
  const [selectedId, setSelectedId] = useState<string>(MODELS[0].id);
  const [gains, setGains] = useState<PidGains>({ ...MODELS[0].defaultGains });
  const [antiWindup, setAntiWindup] = useState(true);
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const [showCode, setShowCode] = useState(false);

  const model = useMemo(
    () => MODELS.find((m) => m.id === selectedId) ?? MODELS[0],
    [selectedId]
  );

  const simPoints = useMemo(
    () => runSimulation(model, gains, antiWindup),
    [model, gains, antiWindup]
  );

  const metrics = useMemo(
    () => computeMetrics(simPoints, model.targetSetpoint),
    [simPoints, model.targetSetpoint]
  );

  const cCode = useMemo(
    () => generateCCode(model, gains, antiWindup),
    [model, gains, antiWindup]
  );

  const handleSelectModel = useCallback(
    (id: string) => {
      const m = MODELS.find((x) => x.id === id) ?? MODELS[0];
      setSelectedId(id);
      setGains({ ...m.defaultGains });
    },
    []
  );
  const handleResetGains = useCallback(() => setGains({ ...model.defaultGains }), [model]);
  const handleKp = useCallback((v: number) => setGains((g) => ({ ...g, kp: v })), []);
  const handleKi = useCallback((v: number) => setGains((g) => ({ ...g, ki: v })), []);
  const handleKd = useCallback((v: number) => setGains((g) => ({ ...g, kd: v })), []);

  const fmtTime = (v: number | null) => (v === null ? "--" : `${v.toFixed(3)} s`);
  const fmtPct = (v: number | null) => (v === null ? "--" : `${v.toFixed(2)} %`);

  return (
    <section
      aria-labelledby={`${uid}-title`}
      style={{ display: "flex", flexDirection: "column", gap: "var(--space-8)" }}
    >
      {/* Header */}
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", marginBottom: "var(--space-3)" }}>
          <span style={{ fontFamily: "monospace", fontSize: "12px", color: "var(--accent)" }}>05 pid studio</span>
          <span style={{ fontFamily: "monospace", fontSize: "12px", color: "var(--muted)" }}>/ closed-loop tuning workbench</span>
        </div>
        <h2
          id={`${uid}-title`}
          style={{ fontFamily: "var(--font-display)", color: "var(--ink)", fontSize: "clamp(1.5rem, 2.5vw + 0.75rem, 2.25rem)", fontWeight: 400, marginBottom: "var(--space-2)" }}
        >
          PID controller tuning studio
        </h2>
        <p style={{ color: "var(--muted)", fontSize: "14px", maxWidth: "var(--measure)", lineHeight: 1.65 }}>
          Simulate Proportional-Integral-Derivative closed-loop control on real physical plant models. Adjust gains, toggle anti-windup, and observe transient step-response behaviour in real time.
        </p>
      </div>

      {/* Plant Selector */}
      <fieldset style={{ border: "none", padding: 0, margin: 0 }}>
        <legend style={{ fontSize: "11px", fontFamily: "monospace", color: "var(--muted)", marginBottom: "var(--space-3)" }}>
          Physical plant model
        </legend>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
            gap: "var(--space-3)",
          }}
        >
          {MODELS.map((m) => {
            const radioId = `${uid}-plant-${m.id}`;
            const isActive = m.id === selectedId;
            return (
              <label
                key={m.id}
                htmlFor={radioId}
                style={{
                  display: "block",
                  padding: "var(--space-4)",
                  border: `1px solid ${isActive ? "var(--accent)" : "var(--border)"}`,
                  borderRadius: "var(--radius-panel)",
                  background: isActive ? "var(--accent-dim)" : "transparent",
                  cursor: "pointer",
                  transition: "border-color var(--dur-fast), background var(--dur-fast)",
                }}
              >
                <input
                  id={radioId}
                  type="radio"
                  name={`${uid}-plant`}
                  value={m.id}
                  checked={isActive}
                  onChange={() => handleSelectModel(m.id)}
                  style={{ position: "absolute", width: "1px", height: "1px", padding: 0, margin: "-1px", overflow: "hidden", clip: "rect(0,0,0,0)", border: 0 }}
                />
                <div style={{ fontSize: "11px", fontFamily: "monospace", color: isActive ? "var(--ink)" : "var(--accent)", marginBottom: "4px" }}>{m.unit}</div>
                <div style={{ fontSize: "13px", fontFamily: "var(--font-body)", color: "var(--ink)", fontWeight: 500, lineHeight: 1.4, marginBottom: "4px" }}>{m.name}</div>
                <div style={{ fontSize: "12px", fontFamily: "var(--font-body)", color: isActive ? "var(--ink)" : "var(--muted)", lineHeight: 1.6 }}>{m.description}</div>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Controls + Chart grid */}
      <div
        data-pid-grid=""
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(200px, 260px) 1fr",
          gap: "var(--space-6)",
          alignItems: "start",
        }}
      >
        {/* Gain Controls */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--space-6)",
            padding: "var(--space-4)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-panel)",
            background: "var(--surface)",
          }}
        >
          <div>
            <div style={{ fontSize: "11px", fontFamily: "monospace", color: "var(--muted)", marginBottom: "var(--space-4)" }}>Gain parameters</div>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-6)" }}>
              <GainSlider id={`${uid}-kp`} label="Kp — Proportional" value={gains.kp} min={0} max={10} step={0.01} onChange={handleKp} />
              <GainSlider id={`${uid}-ki`} label="Ki — Integral" value={gains.ki} min={0} max={8} step={0.01} onChange={handleKi} />
              <GainSlider id={`${uid}-kd`} label="Kd — Derivative" value={gains.kd} min={0} max={2} step={0.001} onChange={handleKd} />
            </div>
          </div>

          <div style={{ paddingTop: "var(--space-4)", borderTop: "1px solid var(--border)" }}>
            <Toggle id={`${uid}-antiwindup`} checked={antiWindup} onChange={setAntiWindup} label="Anti-windup clamping" />
            <p style={{ fontSize: "11px", color: "var(--muted)", marginTop: "var(--space-2)", lineHeight: 1.6 }}>
              Clamps integrator to +/-{ANTIWINDUP_LIMIT} preventing windup during large setpoint steps.
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetGains}
            style={{
              fontSize: "11px",
              fontFamily: "monospace",
              color: "var(--muted)",
              width: "100%",
              padding: "6px 0",
              border: "1px solid var(--border)",
              borderRadius: "var(--radius-control)",
              background: "transparent",
              cursor: "pointer",
              transition: "border-color var(--dur-fast), color var(--dur-fast), background var(--dur-fast)",
            }}
            onMouseEnter={(e) => {
              const b = e.currentTarget;
              b.style.borderColor = "var(--accent)";
              b.style.color = "var(--accent)";
              b.style.background = "var(--accent-dim)";
            }}
            onMouseLeave={(e) => {
              const b = e.currentTarget;
              b.style.borderColor = "var(--border)";
              b.style.color = "var(--muted)";
              b.style.background = "transparent";
            }}
          >
            Reset to tuned defaults
          </button>
        </div>

        {/* Chart area */}
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
          <div style={{ position: "relative" }}>
            <StepResponseChart points={simPoints} model={model} onHover={setTooltip} />
            {tooltip && (
              <div
                aria-live="polite"
                style={{
                  position: "absolute",
                  top: 8,
                  right: 8,
                  background: "var(--bg)",
                  border: "1px solid var(--border)",
                  borderRadius: "var(--radius-panel)",
                  padding: "var(--space-3) var(--space-4)",
                  fontSize: "11px",
                  fontFamily: "monospace",
                  pointerEvents: "none",
                  minWidth: "160px",
                }}
              >
                <div style={{ color: "var(--muted)", marginBottom: 4 }}>t = {tooltip.point.t.toFixed(3)} s</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                  <span style={{ color: "var(--muted)" }}>r(t) = <span style={{ color: "var(--ink)" }}>{tooltip.point.r.toFixed(2)} {model.unit}</span></span>
                  <span style={{ color: "var(--muted)" }}>y(t) = <span style={{ color: "var(--accent)" }}>{tooltip.point.y.toFixed(2)} {model.unit}</span></span>
                  <span style={{ color: "var(--muted)" }}>e(t) = <span style={{ color: "var(--ink)" }}>{tooltip.point.e.toFixed(2)} {model.unit}</span></span>
                </div>
              </div>
            )}
          </div>
          {/* Legend */}
          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-6)", fontSize: "11px", fontFamily: "monospace", color: "var(--muted)" }}>
            <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <svg aria-hidden="true" viewBox="0 0 24 4" width="24" height="4">
                <line x1="0" y1="2" x2="24" y2="2" stroke="var(--muted)" strokeWidth="1.5" strokeDasharray="5 3" />
              </svg>
              Setpoint r(t)
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <svg aria-hidden="true" viewBox="0 0 24 4" width="24" height="4">
                <line x1="0" y1="2" x2="24" y2="2" stroke="var(--accent)" strokeWidth="2" />
              </svg>
              System output y(t)
            </span>
            <span style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <svg aria-hidden="true" viewBox="0 0 12 12" width="12" height="12">
                <rect width="12" height="12" fill="var(--accent-dim)" opacity="0.5" />
              </svg>
              +-2% settling band
            </span>
          </div>
        </div>
      </div>

      {/* Performance Scorecard */}
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "var(--space-3)" }}>
          <span style={{ fontSize: "11px", fontFamily: "monospace", color: "var(--muted)" }}>Transient performance</span>
          <StabilityBadge stability={metrics.stability} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: "var(--space-3)" }}>
          <MetricCell label="Rise time t_r (10% to 90%)" value={fmtTime(metrics.riseTime)} />
          <MetricCell label="Settling time t_s (+-2%)" value={fmtTime(metrics.settlingTime)} />
          <MetricCell label="Peak overshoot M_p" value={fmtPct(metrics.peakOvershoot)} />
          <MetricCell label="Steady-state error e_ss" value={fmtPct(metrics.steadyStateError)} />
        </div>
      </div>

      {/* C Code Generator */}
      <div style={{ border: "1px solid var(--border)", borderRadius: "var(--radius-panel)", overflow: "hidden" }}>
        <button
          type="button"
          id={`${uid}-code-toggle`}
          aria-expanded={showCode}
          aria-controls={`${uid}-code-panel`}
          onClick={() => setShowCode((v) => !v)}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            padding: "var(--space-3) var(--space-4)",
            fontSize: "11px",
            fontFamily: "monospace",
            color: "var(--muted)",
            background: "var(--surface)",
            border: "none",
            cursor: "pointer",
            textAlign: "left",
            transition: "color var(--dur-fast)",
          }}
          onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.color = "var(--accent)"; }}
          onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.color = "var(--muted)"; }}
        >
          <span style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
            <svg aria-hidden="true" viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="5 4 1 8 5 12" />
              <polyline points="11 4 15 8 11 12" />
            </svg>
            Firmware C code generator
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 12 12"
            width="12"
            height="12"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            style={{ transform: showCode ? "rotate(180deg)" : "rotate(0deg)", transition: "transform var(--dur-base)" }}
          >
            <polyline points="2 4 6 8 10 4" />
          </svg>
        </button>

        {showCode && (
          <div id={`${uid}-code-panel`} role="region" aria-label="Generated C firmware code">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "var(--space-2) var(--space-4)",
                background: "var(--bg)",
                borderTop: "1px solid var(--border)",
                borderBottom: "1px solid var(--border)",
              }}
            >
              <span style={{ fontSize: "11px", fontFamily: "monospace", color: "var(--muted)" }}>pid_controller.c -- {model.name}</span>
              <CopyButton textToCopy={cCode} label="C code" />
            </div>
            <pre
              tabIndex={0}
              aria-label="Generated firmware C code"
              style={{
                background: "var(--bg)",
                padding: "var(--space-6)",
                margin: 0,
                overflowX: "auto",
                fontSize: "12px",
                lineHeight: 1.7,
                color: "var(--ink)",
                fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace",
              }}
            >
              <code>{cCode}</code>
            </pre>
          </div>
        )}
      </div>

      {/* Responsive override */}
      <style>{`
        @media (max-width: 640px) {
          [data-pid-grid] {
            grid-template-columns: 1fr !important;
          }
        }
        @media (prefers-reduced-motion: reduce) {
          [data-pid-grid] * {
            transition: none !important;
          }
        }
      `}</style>
    </section>
  );
}
