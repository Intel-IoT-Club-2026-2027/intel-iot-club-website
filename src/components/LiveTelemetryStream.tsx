"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useReducedMotion } from "framer-motion";

export interface TelemetryPacket {
  id: string;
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
}

const NODES: NodeMeta[] = [
  {
    id: "node-01",
    label: "Smart Grocery Basket",
    chip: "ESP32",
    role: "Barcode & Tare System",
    metrics: "MQTT ping 45ms • Heap 184KB",
  },
  {
    id: "node-02",
    label: "Bicycle Locker",
    chip: "ESP32",
    role: "Solenoid Lock & BLE",
    metrics: "Battery 92% • Lock SECURED",
  },
  {
    id: "node-03",
    label: "Environmental Lab",
    chip: "BME280",
    role: "Atmospheric Telemetry",
    metrics: "24.1°C • 56% RH • 412ppm",
  },
  {
    id: "node-04",
    label: "Edge Vision Rig",
    chip: "Jetson Orin Nano",
    role: "YOLOv8n TinyML Stream",
    metrics: "28 FPS • Inference 35ms",
  },
];

const INITIAL_LOGS: TelemetryPacket[] = [
  {
    id: "pkt-init-1",
    timestamp: "01:54:12.104",
    nodeId: "node-01",
    level: "INFO",
    payload: { state: "BOOT_OK", ip: "10.12.189.41", wifi_rssi: -58, heap_kb: 184 },
  },
  {
    id: "pkt-init-2",
    timestamp: "01:54:14.382",
    nodeId: "node-03",
    level: "TELEMETRY",
    payload: { sensor: "BME280", temp_c: 24.1, humidity_pct: 56, co2_ppm: 412, pressure_hpa: 1013.2 },
  },
  {
    id: "pkt-init-3",
    timestamp: "01:54:16.891",
    nodeId: "node-02",
    level: "TELEMETRY",
    payload: { solenoid: "ENGAGED", battery_pct: 92, v_bat_mv: 4180, ble_session: "0x8F2A" },
  },
  {
    id: "pkt-init-4",
    timestamp: "01:54:19.450",
    nodeId: "node-04",
    level: "TELEMETRY",
    payload: { model: "yolov8n", stream: "csi://0", fps: 28.1, inference_ms: 35.0, target_conf: 0.94 },
  },
  {
    id: "pkt-init-5",
    timestamp: "01:54:21.912",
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

function generateRandomPacket(): TelemetryPacket {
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
          timestamp,
          nodeId: "node-01",
          level: "ACK",
          payload: {
            cart_id: "cart-04",
            mqtt_ping_ms: Math.floor(42 + Math.random() * 8),
            status: "ACK_RECEIVED",
            heap_kb: 184,
          },
        };
      }
      return {
        id: pktId,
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
        timestamp,
        nodeId: "node-02",
        level: "TELEMETRY",
        payload: {
          solenoid_state: "CLOSED",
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
        timestamp,
        nodeId: "node-04",
        level: "TELEMETRY",
        payload: {
          engine: "YOLOv8n-TensorRT",
          fps: Number((27.8 + Math.random() * 0.6).toFixed(1)),
          inference_ms: Number((34.8 + Math.random() * 0.7).toFixed(1)),
          detections: [
            { label: "person", conf: 0.94 },
            { label: "bicycle", conf: 0.88 },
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
  const [packetCount, setPacketCount] = useState<number>(INITIAL_LOGS.length);
  const scrollRef = useRef<HTMLDivElement>(null);

  // If user hasn't explicitly toggled, pause if reduced motion is preferred
  const isPlaying = userOverridePlaying !== null ? userOverridePlaying : !prefersReduced;

  const togglePlaying = () => {
    setUserOverridePlaying(!isPlaying);
  };

  // Safe periodic telemetry emitter
  useEffect(() => {
    if (!isPlaying) return;

    let timeoutId: NodeJS.Timeout;

    const scheduleNext = () => {
      // Interval between 2000ms and 3600ms
      const delay = Math.floor(2000 + Math.random() * 1600);
      timeoutId = setTimeout(() => {
        // Pause if document tab is hidden
        if (typeof document !== "undefined" && document.visibilityState === "hidden") {
          scheduleNext();
          return;
        }

        const newPacket = generateRandomPacket();
        setLogs((prev) => {
          const updated = [...prev, newPacket];
          // Keep max 60 packets in memory to prevent memory leaks
          return updated.length > 60 ? updated.slice(updated.length - 60) : updated;
        });
        setPacketCount((c) => c + 1);

        scheduleNext();
      }, delay);
    };

    scheduleNext();

    return () => {
      clearTimeout(timeoutId);
    };
  }, [isPlaying]);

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
      className="bg-surface border border-border rounded-[var(--radius-panel)] p-4 md:p-6 w-full shadow-none overflow-hidden"
    >
      {/* Terminal Title & Global Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-border gap-4">
        <div className="flex items-center gap-3">
          {/* Status pulsing dot */}
          <div className="relative flex items-center justify-center w-3 h-3">
            {isPlaying && (
              <span
                aria-hidden="true"
                className="absolute inline-flex w-full h-full rounded-full bg-accent opacity-60 animate-ping"
              />
            )}
            <span
              className={`relative inline-flex w-2.5 h-2.5 rounded-full ${
                isPlaying ? "bg-accent" : "bg-muted"
              }`}
            />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
                Edge Telemetry Console
              </span>
              <span className="font-mono text-[10px] text-muted border border-border px-1.5 py-0.5 rounded-[var(--radius-control)]">
                MQTT / TLS
              </span>
            </div>
            <p className="font-mono text-[11px] text-muted mt-0.5">
              Simulated campus mesh • {packetCount} packets streamed
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={togglePlaying}
            aria-label={isPlaying ? "Pause telemetry stream" : "Resume telemetry stream"}
            className="font-mono text-xs px-3 py-1.5 border border-border rounded-[var(--radius-control)] bg-bg hover:bg-surface text-ink hover:text-accent transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px flex items-center gap-1.5"
          >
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

          <button
            type="button"
            onClick={handleClear}
            aria-label="Clear telemetry log"
            className="font-mono text-xs px-3 py-1.5 border border-border rounded-[var(--radius-control)] bg-bg hover:bg-surface text-muted hover:text-ink transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px flex items-center gap-1.5"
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

      {/* Node Hardware Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 my-4">
        {NODES.map((node) => {
          const isSelected = selectedFilter === node.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => setSelectedFilter(isSelected ? "all" : node.id)}
              aria-pressed={isSelected}
              className={`text-left p-2.5 border rounded-[var(--radius-control)] transition-all duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                isSelected
                  ? "border-accent bg-accent-dim text-ink"
                  : "border-border bg-bg/50 hover:bg-bg text-muted hover:text-ink"
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[11px] mb-1">
                <span className="text-accent font-semibold">{node.id}</span>
                <span className="text-muted/80 text-[10px] uppercase">{node.chip}</span>
              </div>
              <p className="font-mono text-xs text-ink font-medium truncate">
                {node.label}
              </p>
              <p className="font-mono text-[10px] text-muted mt-1 truncate">
                {node.metrics}
              </p>
            </button>
          );
        })}
      </div>

      {/* Filter Tabs Header */}
      <div className="flex items-center justify-between pb-2 border-b border-border/60">
        <div
          role="tablist"
          aria-label="Filter telemetry logs by node"
          className="flex items-center gap-1.5 flex-wrap font-mono text-xs"
        >
          <span className="text-muted text-[11px] mr-1 hidden sm:inline">Filter:</span>
          <button
            type="button"
            role="tab"
            aria-selected={selectedFilter === "all"}
            onClick={() => setSelectedFilter("all")}
            className={`px-2 py-1 rounded-[var(--radius-control)] border text-[11px] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              selectedFilter === "all"
                ? "border-accent bg-accent-dim text-accent font-medium"
                : "border-transparent text-muted hover:text-ink hover:border-border"
            }`}
          >
            All Nodes ({logs.length})
          </button>
          {NODES.map((n) => (
            <button
              key={n.id}
              type="button"
              role="tab"
              aria-selected={selectedFilter === n.id}
              onClick={() => setSelectedFilter(n.id)}
              className={`px-2 py-1 rounded-[var(--radius-control)] border text-[11px] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                selectedFilter === n.id
                  ? "border-accent bg-accent-dim text-accent font-medium"
                  : "border-transparent text-muted hover:text-ink hover:border-border"
              }`}
            >
              {n.id}
            </button>
          ))}
        </div>

        <span className="font-mono text-[11px] text-muted shrink-0 hidden md:inline">
          {isPlaying ? "LIVE STREAM ACTIVE" : "STREAM PAUSED"}
        </span>
      </div>

      {/* Terminal Log Console */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        tabIndex={0}
        aria-live="polite"
        aria-label="Telemetry packet log feed"
        className="mt-3 bg-bg border border-border rounded-[var(--radius-control)] p-3 h-64 overflow-y-auto terminal-scroll font-mono text-xs select-text focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {filteredLogs.length === 0 ? (
          <div className="h-full flex items-center justify-center text-muted text-xs">
            No telemetry packets in buffer. Click &quot;Resume&quot; or select &quot;All Nodes&quot;.
          </div>
        ) : (
          <div className="flex flex-col gap-1">
            {filteredLogs.map((pkt) => {
              const payloadStr = JSON.stringify(pkt.payload);
              return (
                <div
                  key={pkt.id}
                  className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5 leading-relaxed hover:bg-surface/70 px-2 py-0.5 rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)]"
                >
                  {/* Timestamp */}
                  <span className="text-muted/80 text-[11px] shrink-0 select-none">
                    [{pkt.timestamp}]
                  </span>

                  {/* Node ID */}
                  <span className="text-accent font-semibold shrink-0">
                    {pkt.nodeId}
                  </span>

                  {/* Level tag */}
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-[var(--radius-control)] shrink-0 font-medium ${
                      pkt.level === "ACK"
                        ? "text-accent bg-accent-dim"
                        : pkt.level === "TELEMETRY"
                        ? "text-ink bg-surface border border-border/60"
                        : "text-muted bg-surface/50 border border-border/40"
                    }`}
                  >
                    {pkt.level}
                  </span>

                  {/* JSON Payload */}
                  <span className="text-ink text-[11px] break-all">
                    {payloadStr}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Console Footer Status */}
      <footer className="mt-3 flex items-center justify-between text-muted text-[11px] font-mono">
        <div className="flex items-center gap-2">
          <span>Buffer: {filteredLogs.length} shown</span>
          <span>•</span>
          <span>Auto-scroll: {autoScroll ? "ON" : "OFF"}</span>
        </div>
        <div className="text-[10px] hidden sm:inline">
          Tip: Click node buttons above to filter telemetry packets
        </div>
      </footer>
    </section>
  );
}

export default LiveTelemetryStream;
