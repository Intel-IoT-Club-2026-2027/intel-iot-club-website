"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useReducedMotion } from "framer-motion";

export interface TelemetryPacket {
  id: string;
  seq: number;
  timestamp: string;
  nodeId: "node-01" | "node-02" | "node-03" | "node-04";
  level: "INFO" | "TELEMETRY" | "ACK";
  payload: Record<string, unknown>;
}

interface NodeMeta {
  id: "node-01" | "node-02" | "node-03" | "node-04";
  label: string;
  chip: string;
  role: string;
  metrics: string;
  statusText: string;
}

const NODES: NodeMeta[] = [
  {
    id: "node-01",
    label: "Smart Grocery Basket",
    chip: "ESP32",
    role: "Barcode & Tare System",
    metrics: "45ms RTT • 184KB Heap",
    statusText: "READY / ACTIVE",
  },
  {
    id: "node-02",
    label: "Bicycle Locker",
    chip: "ESP32",
    role: "Solenoid Lock & BLE",
    metrics: "92% Batt • 4180mV",
    statusText: "LOCK SECURED",
  },
  {
    id: "node-03",
    label: "Environmental Lab",
    chip: "BME280",
    role: "Atmospheric Telemetry",
    metrics: "24.1°C • 412ppm CO2",
    statusText: "AIR NOMINAL",
  },
  {
    id: "node-04",
    label: "Edge Vision Rig",
    chip: "Jetson Orin Nano",
    role: "YOLOv8n TinyML Stream",
    metrics: "28.2 FPS • 34.8ms Inf",
    statusText: "TENSORRT ON",
  },
];

const INITIAL_LOGS: TelemetryPacket[] = [
  {
    id: "pkt-init-1",
    seq: 101,
    timestamp: "02:24:12.104",
    nodeId: "node-01",
    level: "INFO",
    payload: { state: "BOOT_OK", ip: "10.12.189.41", wifi_rssi: -58, heap_kb: 184 },
  },
  {
    id: "pkt-init-2",
    seq: 102,
    timestamp: "02:24:14.382",
    nodeId: "node-03",
    level: "TELEMETRY",
    payload: { sensor: "BME280", temp_c: 24.1, humidity_pct: 56.2, co2_ppm: 412, pressure_hpa: 1013.2 },
  },
  {
    id: "pkt-init-3",
    seq: 103,
    timestamp: "02:24:16.891",
    nodeId: "node-02",
    level: "TELEMETRY",
    payload: { solenoid: "ENGAGED", battery_pct: 92, v_bat_mv: 4180, ble_session: "0x8F2A" },
  },
  {
    id: "pkt-init-4",
    seq: 104,
    timestamp: "02:24:19.450",
    nodeId: "node-04",
    level: "TELEMETRY",
    payload: { model: "yolov8n", stream: "csi://0", fps: 28.1, inference_ms: 35.0, target_conf: 0.94 },
  },
  {
    id: "pkt-init-5",
    seq: 105,
    timestamp: "02:24:21.912",
    nodeId: "node-01",
    level: "ACK",
    payload: { topic: "campus/grocery/cart-04", qos: 1, mqtt_rtt_ms: 45, status: "DISPATCHED" },
  },
];

function formatTimestamp(): string {
  const now = new Date();
  const hrs = String(now.getHours()).padStart(2, "0");
  const mins = String(now.getMinutes()).padStart(2, "0");
  const secs = String(now.getSeconds()).padStart(2, "0");
  const ms = String(now.getMilliseconds()).padStart(3, "0");
  return `${hrs}:${mins}:${secs}.${ms}`;
}

function generateRandomPacket(seq: number): TelemetryPacket {
  const nodeIds: NodeMeta["id"][] = ["node-01", "node-02", "node-03", "node-04"];
  const selectedNode = nodeIds[Math.floor(Math.random() * nodeIds.length)];
  const timestamp = formatTimestamp();
  const pktId = `pkt-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

  switch (selectedNode) {
    case "node-01": {
      const isAck = Math.random() > 0.6;
      if (isAck) {
        return {
          id: pktId,
          seq,
          timestamp,
          nodeId: "node-01",
          level: "ACK",
          payload: {
            cart_id: "cart-04",
            mqtt_ping_ms: Math.floor(42 + Math.random() * 8),
            status: "ITEM_REGISTERED",
            heap_kb: 184,
          },
        };
      }
      return {
        id: pktId,
        seq,
        timestamp,
        nodeId: "node-01",
        level: "TELEMETRY",
        payload: {
          scanner: "EAN-13",
          barcode: "8901030912384",
          tare_weight_g: Number((480 + Math.random() * 5).toFixed(1)),
          heap_free_kb: Number((183.5 + Math.random() * 1.2).toFixed(1)),
          rssi_dbm: -58,
        },
      };
    }
    case "node-02": {
      const isAck = Math.random() > 0.65;
      if (isAck) {
        return {
          id: pktId,
          seq,
          timestamp,
          nodeId: "node-02",
          level: "ACK",
          payload: {
            locker_id: "bay-08",
            solenoid: "LOCKED",
            ble_auth: "SESSION_OK",
            ack_token: "0x" + Math.floor(Math.random() * 0xffff).toString(16).toUpperCase(),
          },
        };
      }
      return {
        id: pktId,
        seq,
        timestamp,
        nodeId: "node-02",
        level: "TELEMETRY",
        payload: {
          solenoid_state: "SECURED",
          battery_pct: 92,
          bus_voltage_mv: 4180,
          tamper_switch: "NORMAL",
          cycle_count: 1428,
        },
      };
    }
    case "node-03": {
      const isTelemetry = Math.random() > 0.3;
      if (isTelemetry) {
        return {
          id: pktId,
          seq,
          timestamp,
          nodeId: "node-03",
          level: "TELEMETRY",
          payload: {
            bme280: {
              temp_c: Number((24.0 + Math.random() * 0.4).toFixed(1)),
              humidity_pct: Number((55.8 + Math.random() * 0.6).toFixed(1)),
              pressure_hpa: Number((1012.9 + Math.random() * 0.5).toFixed(1)),
            },
            co2_ppm: Math.floor(410 + Math.random() * 6),
            iaq_index: 26,
          },
        };
      }
      return {
        id: pktId,
        seq,
        timestamp,
        nodeId: "node-03",
        level: "INFO",
        payload: {
          module: "BME280_I2C",
          bus_speed_khz: 400,
          sample_interval_ms: 2000,
          ambient_status: "NOMINAL",
        },
      };
    }
    case "node-04": {
      const isAck = Math.random() > 0.7;
      if (isAck) {
        return {
          id: pktId,
          seq,
          timestamp,
          nodeId: "node-04",
          level: "ACK",
          payload: {
            pipeline: "nvarguscamerasrc",
            sink: "rtsp://edge-04:8554/live",
            stream_state: "RUNNING",
            dropped_frames: 0,
          },
        };
      }
      return {
        id: pktId,
        seq,
        timestamp,
        nodeId: "node-04",
        level: "TELEMETRY",
        payload: {
          engine: "YOLOv8n-TensorRT",
          fps: Number((27.8 + Math.random() * 0.6).toFixed(1)),
          inference_ms: Number((34.8 + Math.random() * 0.7).toFixed(1)),
          detections: [
            { class: "person", conf: 0.94 },
            { class: "bicycle", conf: 0.88 },
          ],
          gpu_temp_c: 46.1,
        },
      };
    }
  }
}

export function LiveTelemetryStream() {
  const prefersReduced = useReducedMotion();
  const [userOverridePlaying, setUserOverridePlaying] = useState<boolean | null>(null);
  const [logs, setLogs] = useState<TelemetryPacket[]>(INITIAL_LOGS);
  const [selectedFilter, setSelectedFilter] = useState<string>("all");
  const [autoScroll, setAutoScroll] = useState<boolean>(true);
  const [seqCounter, setSeqCounter] = useState<number>(106);
  const [rxBlink, setRxBlink] = useState<boolean>(false);
  const [txBlink, setTxBlink] = useState<boolean>(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // If user hasn't explicitly toggled, default to paused when reduced motion is preferred
  const isPlaying = userOverridePlaying !== null ? userOverridePlaying : !prefersReduced;

  const togglePlaying = () => {
    setUserOverridePlaying(!isPlaying);
  };

  // Safe periodic telemetry emitter
  useEffect(() => {
    if (!isPlaying) return;

    let timeoutId: NodeJS.Timeout;
    let rxTimeout: NodeJS.Timeout;
    let txTimeout: NodeJS.Timeout;

    const scheduleNext = () => {
      // Cadence: 2000ms to 3600ms
      const delay = Math.floor(2000 + Math.random() * 1600);
      timeoutId = setTimeout(() => {
        // Pause if document tab is hidden
        if (typeof document !== "undefined" && document.visibilityState === "hidden") {
          scheduleNext();
          return;
        }

        const newSeq = seqCounter;
        const newPacket = generateRandomPacket(newSeq);
        setSeqCounter((s) => s + 1);

        // Trigger hardware RX LED flash
        setRxBlink(true);
        rxTimeout = setTimeout(() => setRxBlink(false), 260);

        if (newPacket.level === "ACK") {
          setTxBlink(true);
          txTimeout = setTimeout(() => setTxBlink(false), 260);
        }

        setLogs((prev) => {
          const updated = [...prev, newPacket];
          // Limit to max 60 packets in memory
          return updated.length > 60 ? updated.slice(updated.length - 60) : updated;
        });

        scheduleNext();
      }, delay);
    };

    scheduleNext();

    return () => {
      clearTimeout(timeoutId);
      clearTimeout(rxTimeout);
      clearTimeout(txTimeout);
    };
  }, [isPlaying, seqCounter]);

  // Auto-scroll log feed
  useEffect(() => {
    if (autoScroll && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs, autoScroll]);

  const handleScroll = useCallback(() => {
    if (!scrollRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 30;
    setAutoScroll(isAtBottom);
  }, []);

  const handleClear = () => {
    setLogs([]);
  };

  const filteredLogs = selectedFilter === "all"
    ? logs
    : logs.filter((log) => log.nodeId === selectedFilter);

  return (
    <section
      role="region"
      aria-label="Simulated IoT telemetry terminal"
      className="bg-surface border border-border rounded-[var(--radius-panel)] p-4 sm:p-5 w-full shadow-[0_4px_24px_rgba(0,0,0,0.5)] overflow-hidden"
    >
      {/* Tactical Instrument Top Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-border/80 gap-4">
        {/* Left: Terminal Identification & Live Hardware LEDs */}
        <div className="flex items-center gap-3">
          {/* Main Pulsing Status Indicator */}
          <div className="relative flex items-center justify-center w-3 h-3 shrink-0">
            {isPlaying && (
              <span
                aria-hidden="true"
                className="absolute inline-flex w-full h-full rounded-full bg-accent opacity-75 animate-ping"
              />
            )}
            <span
              className={`relative inline-flex w-2.5 h-2.5 rounded-full transition-colors duration-150 ${
                isPlaying
                  ? "bg-accent shadow-[0_0_8px_var(--accent)]"
                  : "bg-muted/40"
              }`}
            />
          </div>

          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
                Edge Telemetry Console
              </span>
              <span className="font-mono text-[10px] text-muted border border-border px-1.5 py-0.5 rounded-[var(--radius-control)] bg-bg/60">
                MQTT v3.1.1 {"//"} TLS 1.3
              </span>
            </div>
            <div className="flex items-center gap-3 mt-1 font-mono text-[11px] text-muted">
              <span>Cluster: 4 Nodes</span>
              <span className="text-border">|</span>
              {/* Backlit Instrument Hardware Pips */}
              <div className="flex items-center gap-2 select-none">
                <span className="flex items-center gap-1 text-[10px]">
                  <span
                    className={`inline-block w-1.5 h-1.5 rounded-full transition-all duration-150 ${
                      isPlaying
                        ? "bg-accent shadow-[0_0_6px_var(--accent)]"
                        : "bg-muted/30"
                    }`}
                  />
                  <span>PWR</span>
                </span>

                <span className="flex items-center gap-1 text-[10px]">
                  <span
                    className={`inline-block w-1.5 h-1.5 rounded-full transition-all duration-100 ${
                      rxBlink
                        ? "bg-accent shadow-[0_0_8px_var(--accent)] scale-125"
                        : "bg-muted/20"
                    }`}
                  />
                  <span>RX</span>
                </span>

                <span className="flex items-center gap-1 text-[10px]">
                  <span
                    className={`inline-block w-1.5 h-1.5 rounded-full transition-all duration-100 ${
                      txBlink
                        ? "bg-accent shadow-[0_0_8px_var(--accent)] scale-125"
                        : "bg-muted/20"
                    }`}
                  />
                  <span>TX</span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Tactile Physical Buttons with Hardware Backlight */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Pause / Resume Button with Backlit LED Pip */}
          <button
            type="button"
            onClick={togglePlaying}
            aria-label={isPlaying ? "Pause telemetry stream" : "Resume telemetry stream"}
            className="font-mono text-xs px-3.5 py-1.5 rounded-[var(--radius-control)] border transition-all duration-[var(--dur-fast)] active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent flex items-center gap-2 bg-surface/90 border-border text-ink hover:text-accent hover:border-accent/60 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_1px_3px_rgba(0,0,0,0.4)]"
          >
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 transition-all duration-150 ${
                isPlaying
                  ? "bg-accent shadow-[0_0_6px_var(--accent)]"
                  : "bg-muted/40"
              }`}
            />
            {isPlaying ? (
              <>
                <svg
                  aria-hidden="true"
                  className="w-3 h-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="6" y="4" width="4" height="16" />
                  <rect x="14" y="4" width="4" height="16" />
                </svg>
                <span>Pause</span>
              </>
            ) : (
              <>
                <svg
                  aria-hidden="true"
                  className="w-3 h-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                <span>Resume</span>
              </>
            )}
          </button>

          {/* Clear Buffer Button */}
          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear telemetry log"
            className="font-mono text-xs px-3 py-1.5 rounded-[var(--radius-control)] border transition-all duration-[var(--dur-fast)] active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent flex items-center gap-1.5 bg-surface/90 border-border text-muted hover:text-ink hover:border-border/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.04),0_1px_3px_rgba(0,0,0,0.4)]"
          >
            <svg
              aria-hidden="true"
              className="w-3 h-3"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M3 6h18" />
              <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
              <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
            </svg>
            <span>Clear</span>
          </button>
        </div>
      </div>

      {/* Modular Hardware Channel Cartridges (4 Nodes) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 my-4">
        {NODES.map((node) => {
          const isSelected = selectedFilter === node.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setSelectedFilter(isSelected ? "all" : node.id)}
              aria-pressed={isSelected}
              className={`text-left p-3 rounded-[var(--radius-control)] border transition-all duration-[var(--dur-fast)] active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent relative ${
                isSelected
                  ? "border-accent bg-accent-dim/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_0_16px_rgba(74,158,191,0.2)] text-ink"
                  : "border-border bg-bg/60 hover:bg-bg hover:border-border/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.03),0_1px_3px_rgba(0,0,0,0.4)] text-muted hover:text-ink"
              }`}
            >
              {/* Channel Header with Backlit Status LED */}
              <div className="flex items-center justify-between font-mono text-[10px] mb-1.5">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`inline-block w-1.5 h-1.5 rounded-full transition-all duration-150 ${
                      isSelected
                        ? "bg-accent shadow-[0_0_6px_var(--accent)]"
                        : "bg-accent/40"
                    }`}
                  />
                  <span className="font-semibold text-accent">{node.id}</span>
                </div>
                <span className="text-muted/70 uppercase tracking-wider">{node.chip}</span>
              </div>

              {/* Node Title & Description */}
              <p className="font-mono text-xs text-ink font-medium truncate">
                {node.label}
              </p>
              <p className="font-mono text-[10px] text-muted mt-1 truncate">
                {node.metrics}
              </p>

              {/* Status footer pill */}
              <div className="mt-2.5 pt-2 border-t border-border/50 flex items-center justify-between text-[10px] font-mono">
                <span className="text-muted/80">{node.statusText}</span>
                <span className={`text-[9px] uppercase tracking-wider ${isSelected ? "text-accent font-semibold" : "text-muted/60"}`}>
                  {isSelected ? "[ FILTERED ]" : "SELECT"}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Filter Segmented Buttons with Tactical Hardware Styling */}
      <div className="flex items-center justify-between pb-2.5 border-b border-border/70">
        <div
          role="tablist"
          aria-label="Filter telemetry logs by node"
          className="flex items-center gap-1.5 flex-wrap font-mono text-xs"
        >
          <span className="text-muted text-[11px] mr-1 hidden sm:inline select-none">
            Channel:
          </span>

          <button
            type="button"
            role="tab"
            aria-selected={selectedFilter === "all"}
            onClick={() => setSelectedFilter("all")}
            className={`px-2.5 py-1 rounded-[var(--radius-control)] border text-[11px] font-mono transition-all duration-[var(--dur-fast)] active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent flex items-center gap-1.5 ${
              selectedFilter === "all"
                ? "border-accent bg-accent-dim text-accent font-semibold shadow-[0_0_10px_rgba(74,158,191,0.25)]"
                : "border-border/60 bg-surface text-muted hover:text-ink hover:border-border shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
            }`}
          >
            <span
              className={`w-1 h-1 rounded-full ${
                selectedFilter === "all" ? "bg-accent" : "bg-muted/40"
              }`}
            />
            <span>All Channels ({logs.length})</span>
          </button>

          {NODES.map((n) => {
            const isActive = selectedFilter === n.id;
            return (
              <button
                key={n.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedFilter(n.id)}
                className={`px-2 py-1 rounded-[var(--radius-control)] border text-[11px] font-mono transition-all duration-[var(--dur-fast)] active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent flex items-center gap-1.5 ${
                  isActive
                    ? "border-accent bg-accent-dim text-accent font-semibold shadow-[0_0_10px_rgba(74,158,191,0.25)]"
                    : "border-border/60 bg-surface text-muted hover:text-ink hover:border-border shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
                }`}
              >
                <span
                  className={`w-1 h-1 rounded-full ${
                    isActive ? "bg-accent" : "bg-muted/40"
                  }`}
                />
                <span>{n.id}</span>
              </button>
            );
          })}
        </div>

        <span className="font-mono text-[10px] text-muted shrink-0 hidden md:inline tracking-wider uppercase">
          {isPlaying ? "STATUS: STREAMING (MQTT 45ms)" : "STATUS: HALTED"}
        </span>
      </div>

      {/* Recessed High-Density Instrumentation Console Display */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        tabIndex={0}
        aria-live="polite"
        aria-label="Telemetry packet log feed"
        className="mt-3 bg-[#090C10] border border-border/80 rounded-[var(--radius-control)] p-3 h-64 overflow-y-auto terminal-scroll font-mono text-xs select-text shadow-[inset_0_2px_8px_rgba(0,0,0,0.7)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {filteredLogs.length === 0 ? (
          <div className="h-full flex items-center justify-center text-muted text-xs font-mono">
            {"//"} Buffer flushed. Select &quot;Resume&quot; or switch channels.
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            {filteredLogs.map((pkt) => {
              return (
                <div
                  key={pkt.id}
                  className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5 leading-relaxed hover:bg-surface/60 px-2 py-0.5 rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)]"
                >
                  {/* Sequence number */}
                  <span className="text-muted/40 text-[10px] select-none shrink-0">
                    #{String(pkt.seq).padStart(4, "0")}
                  </span>

                  {/* Timestamp */}
                  <span className="text-muted/80 text-[11px] shrink-0 select-none">
                    [{pkt.timestamp}]
                  </span>

                  {/* Node ID */}
                  <span className="text-accent font-semibold shrink-0">
                    {pkt.nodeId}
                  </span>

                  {/* Level tag with subtle backlit glow */}
                  <span
                    className={`text-[9px] uppercase px-1.5 py-0.2 rounded-[var(--radius-control)] shrink-0 font-medium ${
                      pkt.level === "ACK"
                        ? "text-accent bg-accent-dim border border-accent/40 shadow-[0_0_6px_rgba(74,158,191,0.2)]"
                        : pkt.level === "TELEMETRY"
                        ? "text-ink bg-surface border border-border/70"
                        : "text-muted bg-surface/50 border border-border/40"
                    }`}
                  >
                    {pkt.level}
                  </span>

                  {/* Structured Payload Rendering (Keys in text-muted, Values in text-ink) */}
                  <span className="font-mono text-[11px] leading-relaxed break-all">
                    {Object.entries(pkt.payload).map(([k, v], idx, arr) => {
                      const valStr = typeof v === "object" ? JSON.stringify(v) : String(v);
                      const isLast = idx === arr.length - 1;
                      const isKeyMetric =
                        k.includes("status") ||
                        k.includes("state") ||
                        k.includes("fps") ||
                        k.includes("auth") ||
                        k.includes("solenoid");

                      return (
                        <span key={k} className="inline-block mr-2">
                          <span className="text-muted/70">{k}:</span>
                          <span
                            className={
                              isKeyMetric
                                ? "text-accent font-medium ml-1"
                                : "text-ink ml-1"
                            }
                          >
                            {valStr}
                          </span>
                          {!isLast && <span className="text-muted/30 ml-1">,</span>}
                        </span>
                      );
                    })}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Instrumentation Console Footer Status */}
      <footer className="mt-3 flex items-center justify-between text-muted text-[11px] font-mono">
        <div className="flex items-center gap-2">
          <span>Buffer: {filteredLogs.length} frames</span>
          <span className="text-border">•</span>
          <span>Auto-scroll: {autoScroll ? "LOCKED" : "MANUAL"}</span>
        </div>
        <div className="text-[10px] hidden sm:inline text-muted/70">
          Intel IoT Club Embedded Mesh {"//"} Physical AI &amp; Software Wings
        </div>
      </footer>
    </section>
  );
}

export default LiveTelemetryStream;
