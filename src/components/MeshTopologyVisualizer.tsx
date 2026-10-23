"use client";

import React, { useState, useMemo, useRef, useCallback } from "react";
import { useReducedMotion } from "framer-motion";
import meshTopologiesData from "@/content/mesh-topologies.json";

/* ── Types ─────────────────────────────────────────────────────────── */

export type NodeRole = "coordinator" | "router" | "end_device";

export interface MeshNode {
  id: string;
  label: string;
  role: NodeRole;
  x: number;
  y: number;
  batteryPct: number;
}

export interface MeshTopologyPreset {
  id: string;
  name: string;
  frequencyMhz: number;
  txPowerDbm: number;
  rxSensitivityDbm: number;
  nodes: MeshNode[];
  description: string;
}

export interface NodePositionState {
  x: number;
  y: number;
  failed?: boolean;
}

export interface LinkCalculation {
  fromId: string;
  toId: string;
  fromLabel: string;
  toLabel: string;
  distanceMeters: number;
  fsplDbm: number;
  rssiDbm: number;
  quality: "strong" | "moderate" | "weak" | "out_of_range";
  isValidLink: boolean;
}

export interface HopLogEntry {
  id: string;
  timestamp: string;
  sourceLabel: string;
  pathLabels: string[];
  hopCount: number;
  minRssiDbm: number;
  status: "delivered" | "dropped";
  notes: string;
}

/* ── RF Mathematical Calculations (Friis FSPL Formula) ────────────── */

/**
 * Computes Free-Space Path Loss (FSPL) using the Friis transmission equation:
 * FSPL (dB) = 20 * log10(d) + 20 * log10(f) - 147.55
 * where:
 *   d = distance in meters (clamped >= 1m to prevent log10(0))
 *   f = carrier frequency in Hz (frequencyMhz * 1e6)
 */
export function calculateFSPL(distanceMeters: number, frequencyMhz: number): number {
  const d = Math.max(1, distanceMeters);
  const fHz = frequencyMhz * 1e6;
  const fspl = 20 * Math.log10(d) + 20 * Math.log10(fHz) - 147.55;
  return Number(fspl.toFixed(2));
}

/**
 * Computes Received Signal Strength Indicator (RSSI):
 * RSSI (dBm) = Ptx - FSPL
 */
export function calculateRSSI(txPowerDbm: number, fsplDbm: number): number {
  return Number((txPowerDbm - fsplDbm).toFixed(2));
}

/**
 * Evaluates wireless link quality from RSSI and receiver sensitivity:
 * - strong: RSSI > -75 dBm
 * - moderate: -75 dBm >= RSSI > -95 dBm
 * - weak: -95 dBm >= RSSI > sensitivity
 * - out_of_range: RSSI <= sensitivity
 */
export function evaluateLinkQuality(
  rssiDbm: number,
  rxSensitivityDbm: number,
): "strong" | "moderate" | "weak" | "out_of_range" {
  if (rssiDbm > -75) return "strong";
  if (rssiDbm > -95) return "moderate";
  if (rssiDbm > rxSensitivityDbm) return "weak";
  return "out_of_range";
}

function initNodesState(preset: MeshTopologyPreset): Record<string, NodePositionState> {
  const initial: Record<string, NodePositionState> = {};
  for (const node of preset.nodes) {
    initial[node.id] = { x: node.x, y: node.y, failed: false };
  }
  return initial;
}

/* ── Main Component ─────────────────────────────────────────────────── */

export function MeshTopologyVisualizer() {
  const topologies = meshTopologiesData as MeshTopologyPreset[];
  const prefersReduced = useReducedMotion();

  // Active Preset Selection
  const [selectedTopologyId, setSelectedTopologyId] = useState<string>(
    topologies[0]?.id ?? "smart-agriculture-mesh",
  );

  const currentTopology = useMemo(() => {
    return (
      topologies.find((t) => t.id === selectedTopologyId) ?? topologies[0]
    );
  }, [topologies, selectedTopologyId]);

  // Node Positions and Failures map
  const [nodesState, setNodesState] = useState<Record<string, NodePositionState>>(() =>
    initNodesState(currentTopology),
  );

  // Selected Node for detailed telemetry inspection
  const [selectedNodeId, setSelectedNodeId] = useState<string>("node-3");

  // Selected Source Node for test packet transmission
  const [packetSourceId, setPacketSourceId] = useState<string>("node-3");

  // Hovered Link or Node
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

  // Self-Healing Event Banner
  const [healingNotice, setHealingNotice] = useState<string | null>(null);

  // Packet Transmission Animation State
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [packetPosition, setPacketPosition] = useState<{ x: number; y: number } | null>(null);

  // Telemetry Packet Transmission History Log
  const [hopHistory, setHopHistory] = useState<HopLogEntry[]>([]);

  // Dragging state for SVG canvas
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const dragStartRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    nodeStartX: number;
    nodeStartY: number;
  } | null>(null);

  const svgCanvasRef = useRef<SVGSVGElement | null>(null);

  // Handle switching preset topology
  const handleSelectTopology = useCallback((presetId: string) => {
    const target = topologies.find((t) => t.id === presetId);
    if (!target) return;
    setSelectedTopologyId(presetId);
    setNodesState(initNodesState(target));
    const firstEnd = target.nodes.find((n) => n.role === "end_device") ?? target.nodes[1];
    if (firstEnd) {
      setSelectedNodeId(firstEnd.id);
      setPacketSourceId(firstEnd.id);
    }
    setHealingNotice(null);
    setIsTransmitting(false);
    setPacketPosition(null);
  }, [topologies]);

  // Merged node list with live positions and active/failed status
  const liveNodes = useMemo(() => {
    return currentTopology.nodes.map((n) => {
      const state = nodesState[n.id];
      return {
        ...n,
        x: state ? state.x : n.x,
        y: state ? state.y : n.y,
        failed: state ? Boolean(state.failed) : false,
      };
    });
  }, [currentTopology, nodesState]);

  // Compute all potential link calculations between pairs of nodes
  const linkCalculations = useMemo(() => {
    const links: LinkCalculation[] = [];
    const n = liveNodes.length;

    for (let i = 0; i < n; i += 1) {
      for (let j = i + 1; j < n; j += 1) {
        const a = liveNodes[i];
        const b = liveNodes[j];

        // End devices do not route to other end devices in a star-mesh cluster
        if (a.role === "end_device" && b.role === "end_device") {
          continue;
        }

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const distanceMeters = Number(Math.sqrt(dx * dx + dy * dy).toFixed(1));

        const fsplDbm = calculateFSPL(distanceMeters, currentTopology.frequencyMhz);
        const rssiDbm = calculateRSSI(currentTopology.txPowerDbm, fsplDbm);
        const quality = evaluateLinkQuality(rssiDbm, currentTopology.rxSensitivityDbm);

        // A link is physically viable if neither node is failed and RSSI > rxSensitivity
        const isHardwareActive = !a.failed && !b.failed;
        const isValidLink = isHardwareActive && quality !== "out_of_range";

        links.push({
          fromId: a.id,
          toId: b.id,
          fromLabel: a.label,
          toLabel: b.label,
          distanceMeters,
          fsplDbm,
          rssiDbm,
          quality,
          isValidLink,
        });
      }
    }
    return links;
  }, [liveNodes, currentTopology]);

  // Dynamic Mesh Routing Algorithm (Shortest Path / Lowest Path Loss to Gateway)
  // Computes the active route from each node to the coordinator gateway
  const routingTable = useMemo(() => {
    const gateway = liveNodes.find((n) => n.role === "coordinator");
    const routes: Record<
      string,
      {
        path: string[]; // sequence of node IDs from source to gateway
        links: LinkCalculation[];
        reachable: boolean;
        bottleneckRssiDbm: number;
        reason?: string;
      }
    > = {};

    if (!gateway) return routes;

    // Build adjacency list for active links
    const adj: Record<string, Array<{ toId: string; link: LinkCalculation; weight: number }>> = {};
    for (const node of liveNodes) {
      adj[node.id] = [];
    }

    for (const link of linkCalculations) {
      if (!link.isValidLink) continue;
      // Weight penalizes higher path loss while prioritizing fewer hops
      const weight = 100 + link.fsplDbm;
      adj[link.fromId].push({ toId: link.toId, link, weight });
      adj[link.toId].push({ toId: link.fromId, link, weight });
    }

    // Dijkstra from every node to the gateway
    for (const source of liveNodes) {
      if (source.id === gateway.id) {
        routes[source.id] = {
          path: [gateway.id],
          links: [],
          reachable: true,
          bottleneckRssiDbm: 0,
        };
        continue;
      }

      if (source.failed) {
        routes[source.id] = {
          path: [],
          links: [],
          reachable: false,
          bottleneckRssiDbm: -999,
          reason: "Node is set to Failed / Offline",
        };
        continue;
      }

      // Priority queue / simple min-distance search
      const dist: Record<string, number> = {};
      const prev: Record<string, { node: string; link: LinkCalculation } | null> = {};
      const visited = new Set<string>();

      for (const n of liveNodes) {
        dist[n.id] = Infinity;
        prev[n.id] = null;
      }
      dist[source.id] = 0;

      while (visited.size < liveNodes.length) {
        let u: string | null = null;
        let minDist = Infinity;

        for (const n of liveNodes) {
          if (!visited.has(n.id) && dist[n.id] < minDist) {
            minDist = dist[n.id];
            u = n.id;
          }
        }

        if (u === null || u === gateway.id || minDist === Infinity) {
          break;
        }

        visited.add(u);

        for (const edge of adj[u]) {
          if (visited.has(edge.toId)) continue;
          const alt = dist[u] + edge.weight;
          if (alt < dist[edge.toId]) {
            dist[edge.toId] = alt;
            prev[edge.toId] = { node: u, link: edge.link };
          }
        }
      }

      if (dist[gateway.id] === Infinity) {
        routes[source.id] = {
          path: [],
          links: [],
          reachable: false,
          bottleneckRssiDbm: -999,
          reason: "No active RF link or intermediate router path to Gateway",
        };
      } else {
        // Reconstruct path from gateway back to source
        const path: string[] = [];
        const links: LinkCalculation[] = [];
        let curr = gateway.id;

        while (curr !== source.id) {
          path.unshift(curr);
          const p = prev[curr];
          if (!p) break;
          links.unshift(p.link);
          curr = p.node;
        }
        path.unshift(source.id);

        let minRssi = Infinity;
        for (const l of links) {
          if (l.rssiDbm < minRssi) minRssi = l.rssiDbm;
        }

        routes[source.id] = {
          path,
          links,
          reachable: true,
          bottleneckRssiDbm: minRssi === Infinity ? 0 : minRssi,
        };
      }
    }

    return routes;
  }, [liveNodes, linkCalculations]);

  // Set of active link keys (fromId-toId or toId-fromId) that are currently used by active routes
  const activeRouteLinkKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const route of Object.values(routingTable)) {
      if (!route.reachable || route.path.length < 2) continue;
      for (let i = 0; i < route.path.length - 1; i += 1) {
        const a = route.path[i];
        const b = route.path[i + 1];
        keys.add(`${a}--${b}`);
        keys.add(`${b}--${a}`);
      }
    }
    return keys;
  }, [routingTable]);

  // Toggle router failure (Active vs Failed / Offline)
  const toggleRouterFailure = useCallback((nodeId: string) => {
    setNodesState((prev) => {
      const current = prev[nodeId];
      if (!current) return prev;
      const nextFailed = !current.failed;

      const targetNode = liveNodes.find((n) => n.id === nodeId);
      const label = targetNode?.label ?? nodeId;

      if (nextFailed) {
        setHealingNotice(
          `Self-healing triggered: Router "${label}" toggled OFFLINE. Mesh dynamically discovering alternate multi-hop route.`,
        );
      } else {
        setHealingNotice(
          `Router "${label}" restored to ONLINE. Mesh re-evaluating optimal path metrics.`,
        );
      }

      return {
        ...prev,
        [nodeId]: {
          ...current,
          failed: nextFailed,
        },
      };
    });
  }, [liveNodes]);

  // Reset positions and failures back to default preset
  const handleResetTopology = useCallback(() => {
    setNodesState(initNodesState(currentTopology));
    setHealingNotice("All node coordinates and router states restored to preset default.");
    setIsTransmitting(false);
    setPacketPosition(null);
  }, [currentTopology]);

  // Pointer Drag Handlers for SVG nodes
  const handlePointerDown = useCallback(
    (nodeId: string, e: React.PointerEvent) => {
      e.stopPropagation();
      const node = nodesState[nodeId];
      if (!node) return;

      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      dragStartRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        nodeStartX: node.x,
        nodeStartY: node.y,
      };
      setDraggingNodeId(nodeId);
      setSelectedNodeId(nodeId);
    },
    [nodesState],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!draggingNodeId || !dragStartRef.current || !svgCanvasRef.current) return;

      const rect = svgCanvasRef.current.getBoundingClientRect();
      const viewBoxWidth = 480;
      const viewBoxHeight = 300;

      const scaleX = viewBoxWidth / (rect.width || 1);
      const scaleY = viewBoxHeight / (rect.height || 1);

      const deltaX = (e.clientX - dragStartRef.current.startX) * scaleX;
      const deltaY = (e.clientY - dragStartRef.current.startY) * scaleY;

      // Clamp node position to SVG canvas bounds with margin for labels
      const newX = Math.round(Math.max(35, Math.min(445, dragStartRef.current.nodeStartX + deltaX)));
      const newY = Math.round(Math.max(35, Math.min(265, dragStartRef.current.nodeStartY + deltaY)));

      setNodesState((prev) => {
        const cur = prev[draggingNodeId];
        if (!cur) return prev;
        return {
          ...prev,
          [draggingNodeId]: { ...cur, x: newX, y: newY },
        };
      });
    },
    [draggingNodeId],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (draggingNodeId && dragStartRef.current) {
        try {
          (e.currentTarget as Element).releasePointerCapture(dragStartRef.current.pointerId);
        } catch {
          // ignore if already released
        }
      }
      setDraggingNodeId(null);
      dragStartRef.current = null;
    },
    [draggingNodeId],
  );

  // Keyboard navigation for moving selected node
  const handleNodeKeyDown = useCallback(
    (nodeId: string, e: React.KeyboardEvent) => {
      const step = e.shiftKey ? 20 : 10;
      let dx = 0;
      let dy = 0;

      if (e.key === "ArrowLeft") dx = -step;
      else if (e.key === "ArrowRight") dx = step;
      else if (e.key === "ArrowUp") dy = -step;
      else if (e.key === "ArrowDown") dy = step;
      else if (e.key === "Enter" || e.key === " ") {
        const node = liveNodes.find((n) => n.id === nodeId);
        if (node?.role === "router") {
          e.preventDefault();
          toggleRouterFailure(nodeId);
        }
        return;
      } else {
        return;
      }

      e.preventDefault();
      setNodesState((prev) => {
        const cur = prev[nodeId];
        if (!cur) return prev;
        const newX = Math.max(35, Math.min(445, cur.x + dx));
        const newY = Math.max(35, Math.min(265, cur.y + dy));
        return {
          ...prev,
          [nodeId]: { ...cur, x: newX, y: newY },
        };
      });
    },
    [liveNodes, toggleRouterFailure],
  );

  // Send Test Telemetry Packet Animation along active route
  const handleSendPacket = useCallback(() => {
    if (isTransmitting) return;

    const sourceNode = liveNodes.find((n) => n.id === packetSourceId);
    const route = routingTable[packetSourceId];

    if (!sourceNode || !route) return;

    const now = new Date();
    const timeStr = now.toTimeString().split(" ")[0] ?? "12:00:00";

    if (!route.reachable || route.path.length < 2) {
      // Packet dropped immediately
      setHopHistory((prev) => [
        {
          id: `pkt-${Date.now().toString().slice(-4)}`,
          timestamp: timeStr,
          sourceLabel: sourceNode.label,
          pathLabels: [sourceNode.label],
          hopCount: 0,
          minRssiDbm: -999,
          status: "dropped",
          notes: route.reason || "Orphaned end device — no surviving route to Gateway.",
        },
        ...prev.slice(0, 9),
      ]);
      setHealingNotice(`Packet transmission dropped: ${sourceNode.label} has no path to Gateway.`);
      return;
    }

    const pathNodes = route.path.map((id) => liveNodes.find((n) => n.id === id)!);
    setIsTransmitting(true);

    if (prefersReduced) {
      // Instant delivery without animation for reduced motion
      setIsTransmitting(false);
      setHopHistory((prev) => [
        {
          id: `pkt-${Date.now().toString().slice(-4)}`,
          timestamp: timeStr,
          sourceLabel: sourceNode.label,
          pathLabels: pathNodes.map((n) => n.label),
          hopCount: route.path.length - 1,
          minRssiDbm: route.bottleneckRssiDbm,
          status: "delivered",
          notes: `Delivered via ${route.path.length - 1} hops (Bottleneck RSSI: ${route.bottleneckRssiDbm.toFixed(1)} dBm).`,
        },
        ...prev.slice(0, 9),
      ]);
      setHealingNotice(
        `Telemetry packet delivered to Gateway in ${route.path.length - 1} hops without motion.`,
      );
      return;
    }

    // Step-by-step hop animation
    let currentHop = 0;
    const totalHops = pathNodes.length - 1;

    setPacketPosition({ x: pathNodes[0].x, y: pathNodes[0].y });

    const animateHop = () => {
      if (currentHop >= totalHops) {
        setIsTransmitting(false);
        setPacketPosition(null);
        setHopHistory((prev) => [
          {
            id: `pkt-${Date.now().toString().slice(-4)}`,
            timestamp: timeStr,
            sourceLabel: sourceNode.label,
            pathLabels: pathNodes.map((n) => n.label),
            hopCount: totalHops,
            minRssiDbm: route.bottleneckRssiDbm,
            status: "delivered",
            notes: `Successfully delivered to Gateway via ${totalHops} hops.`,
          },
          ...prev.slice(0, 9),
        ]);
        setHealingNotice(`Telemetry packet delivered to Gateway in ${totalHops} hops.`);
        return;
      }

      const fromNode = pathNodes[currentHop];
      const toNode = pathNodes[currentHop + 1];
      const durationMs = 450;
      const startTime = performance.now();

      const step = (nowTime: number) => {
        const elapsed = nowTime - startTime;
        const progress = Math.min(1, elapsed / durationMs);

        const currentX = fromNode.x + (toNode.x - fromNode.x) * progress;
        const currentY = fromNode.y + (toNode.y - fromNode.y) * progress;
        setPacketPosition({ x: currentX, y: currentY });

        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          currentHop += 1;
          setTimeout(animateHop, 80);
        }
      };

      requestAnimationFrame(step);
    };

    setTimeout(animateHop, 60);
  }, [isTransmitting, packetSourceId, liveNodes, routingTable, prefersReduced]);

  // Selected Node Details
  const selectedNode = useMemo(() => {
    return liveNodes.find((n) => n.id === selectedNodeId) ?? liveNodes[0];
  }, [liveNodes, selectedNodeId]);

  const selectedNodeRoute = useMemo(() => {
    return routingTable[selectedNodeId];
  }, [routingTable, selectedNodeId]);

  // Links connected to the selected node
  const selectedNodeLinks = useMemo(() => {
    return linkCalculations.filter(
      (l) => l.fromId === selectedNodeId || l.toId === selectedNodeId,
    );
  }, [linkCalculations, selectedNodeId]);

  return (
    <div className="w-full bg-surface border border-border rounded-[var(--radius-panel)] p-4 sm:p-6 text-ink">
      {/* ── Top Bar: Preset Selector & Radio Metadata ──────────────────── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-border">
        <div>
          <span className="font-mono text-xs text-accent uppercase tracking-wider block mb-1">
            RF Mesh Topology Preset
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {topologies.map((t) => {
              const isActive = t.id === selectedTopologyId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectTopology(t.id)}
                  aria-pressed={isActive}
                  className={`px-3 py-1.5 text-xs font-mono rounded-[var(--radius-control)] border transition-all duration-[var(--dur-fast)] ${
                    isActive
                      ? "bg-accent text-bg border-accent font-semibold"
                      : "bg-surface text-ink border-border hover:border-muted hover:bg-accent-dim"
                  }`}
                >
                  {t.frequencyMhz} MHz &bull; {t.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Global Radio Parameters Badges */}
        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          <div className="bg-bg border border-border px-2.5 py-1.5 rounded-[var(--radius-control)]">
            <span className="text-muted block text-[10px]">CARRIER FREQ</span>
            <span className="text-ink font-semibold">{currentTopology.frequencyMhz} MHz</span>
          </div>
          <div className="bg-bg border border-border px-2.5 py-1.5 rounded-[var(--radius-control)]">
            <span className="text-muted block text-[10px]">TX POWER (Ptx)</span>
            <span className="text-accent font-semibold">+{currentTopology.txPowerDbm} dBm</span>
          </div>
          <div className="bg-bg border border-border px-2.5 py-1.5 rounded-[var(--radius-control)]">
            <span className="text-muted block text-[10px]">RX SENSITIVITY</span>
            <span className="text-ink font-semibold">{currentTopology.rxSensitivityDbm} dBm</span>
          </div>
          <button
            type="button"
            onClick={handleResetTopology}
            aria-label="Reset node coordinates and router states"
            className="px-2.5 py-1.5 text-xs text-muted hover:text-ink bg-surface border border-border rounded-[var(--radius-control)] hover:border-accent transition-colors"
          >
            Reset Topology
          </button>
        </div>
      </div>

      {/* Preset Description */}
      <p className="text-muted text-xs sm:text-sm mt-3 mb-4 max-w-[var(--measure)]">
        {currentTopology.description}
      </p>

      {/* ── Dynamic Self-Healing Event Alert ───────────────────────────── */}
      {healingNotice && (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 p-3 bg-bg border border-accent rounded-[var(--radius-control)] flex items-start gap-2.5 text-xs animate-fade"
        >
          <svg
            className="w-4 h-4 text-accent shrink-0 mt-0.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 2v4" />
            <path d="m4.93 4.93 2.83 2.83" />
            <path d="M2 12h4" />
            <path d="m4.93 19.07 2.83-2.83" />
            <path d="M12 22v-4" />
            <path d="m19.07 19.07-2.83-2.83" />
            <path d="M22 12h-4" />
            <path d="m19.07 4.93-2.83 2.83" />
          </svg>
          <span className="text-ink leading-relaxed font-mono">{healingNotice}</span>
        </div>
      )}

      {/* ── Main Canvas & Controls Section ─────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left / Top Canvas Column (8 cols on lg) */}
        <div className="lg:col-span-8 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs font-mono text-muted">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-accent" />
              Interactive RF Mesh Canvas (Drag nodes &bull; Click router to toggle fail)
            </span>
            <span>Scale: 1 unit = 1 meter</span>
          </div>

          {/* SVG Canvas Container */}
          <div
            className="relative w-full aspect-[16/10] bg-bg border border-border rounded-[var(--radius-panel)] overflow-hidden select-none touch-none focus-within:ring-2 focus-within:ring-accent"
            role="region"
            aria-label="Interactive RF mesh network canvas"
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
          >
            <svg
              ref={svgCanvasRef}
              viewBox="0 0 480 300"
              className="w-full h-full cursor-default"
              preserveAspectRatio="xMidYMid meet"
            >
              <defs>
                {/* Background Grid Pattern */}
                <pattern id="meshGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path
                    d="M 40 0 L 0 0 0 40"
                    fill="none"
                    stroke="var(--border)"
                    strokeWidth="0.5"
                    strokeOpacity="0.4"
                  />
                  <circle cx="0" cy="0" r="0.8" fill="var(--muted)" fillOpacity="0.4" />
                </pattern>

                {/* Coordinator Broadcast Ring Pulse */}
                <filter id="nodeGlow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="0" stdDeviation="2" floodColor="var(--accent)" floodOpacity="0.3" />
                </filter>
              </defs>

              {/* Grid Background */}
              <rect width="480" height="300" fill="url(#meshGrid)" />

              {/* 100m Grid Axis Labels */}
              <text x="100" y="292" fill="var(--muted)" fontSize="8" fontFamily="monospace" opacity="0.6">
                100m
              </text>
              <text x="200" y="292" fill="var(--muted)" fontSize="8" fontFamily="monospace" opacity="0.6">
                200m
              </text>
              <text x="300" y="292" fill="var(--muted)" fontSize="8" fontFamily="monospace" opacity="0.6">
                300m
              </text>
              <text x="400" y="292" fill="var(--muted)" fontSize="8" fontFamily="monospace" opacity="0.6">
                400m
              </text>
              <text x="6" y="100" fill="var(--muted)" fontSize="8" fontFamily="monospace" opacity="0.6">
                100m
              </text>
              <text x="6" y="200" fill="var(--muted)" fontSize="8" fontFamily="monospace" opacity="0.6">
                200m
              </text>

              {/* ── Wireless Link Lines ──────────────────────────────── */}
              {linkCalculations.map((link) => {
                const nodeA = liveNodes.find((n) => n.id === link.fromId);
                const nodeB = liveNodes.find((n) => n.id === link.toId);
                if (!nodeA || !nodeB) return null;

                const isLinkActiveRoute = activeRouteLinkKeys.has(`${link.fromId}--${link.toId}`);
                const isHovered =
                  hoveredNodeId === link.fromId || hoveredNodeId === link.toId;

                // Color mapping tracing strictly to tokens.css
                let strokeColor = "var(--border)";
                let strokeWidth = 1;
                let strokeDash = "none";
                let strokeOpacity = 0.35;

                if (!link.isValidLink) {
                  strokeColor = "var(--status-weak)";
                  strokeDash = "3 4";
                  strokeOpacity = 0.2;
                } else if (isLinkActiveRoute) {
                  strokeColor = "var(--accent)";
                  strokeWidth = 2.5;
                  strokeOpacity = 1;
                } else if (link.quality === "strong") {
                  strokeColor = "var(--status-strong)";
                  strokeWidth = 1.25;
                  strokeOpacity = isHovered ? 0.9 : 0.45;
                } else if (link.quality === "moderate") {
                  strokeColor = "var(--status-moderate)";
                  strokeWidth = 1.25;
                  strokeDash = "4 3";
                  strokeOpacity = isHovered ? 0.9 : 0.4;
                } else {
                  strokeColor = "var(--status-weak)";
                  strokeDash = "2 3";
                  strokeOpacity = 0.35;
                }

                // Midpoint for distance & RSSI badge
                const midX = (nodeA.x + nodeB.x) / 2;
                const midY = (nodeA.y + nodeB.y) / 2;

                return (
                  <g key={`${link.fromId}-${link.toId}`}>
                    <line
                      x1={nodeA.x}
                      y1={nodeA.y}
                      x2={nodeB.x}
                      y2={nodeB.y}
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      strokeDasharray={strokeDash}
                      strokeOpacity={strokeOpacity}
                      className="transition-colors duration-[var(--dur-base)]"
                    />

                    {/* Show live distance/RSSI tag on active routes or hover */}
                    {(isLinkActiveRoute || isHovered) && (
                      <g transform={`translate(${midX}, ${midY})`}>
                        <rect
                          x="-28"
                          y="-9"
                          width="56"
                          height="18"
                          rx="2"
                          fill="var(--surface)"
                          stroke={isLinkActiveRoute ? "var(--accent)" : "var(--border)"}
                          strokeWidth="1"
                        />
                        <text
                          x="0"
                          y="3"
                          textAnchor="middle"
                          fill={isLinkActiveRoute ? "var(--ink)" : "var(--muted)"}
                          fontSize="7.5"
                          fontFamily="monospace"
                          fontWeight="bold"
                        >
                          {link.distanceMeters}m &bull; {link.rssiDbm}dBm
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* ── Packet Transmission Animated Dot ─────────────────── */}
              {isTransmitting && packetPosition && (
                <g transform={`translate(${packetPosition.x}, ${packetPosition.y})`}>
                  <circle
                    r="6"
                    fill="var(--ink)"
                    stroke="var(--accent)"
                    strokeWidth="2"
                    className="animate-pulse"
                  />
                  <circle r="2.5" fill="var(--accent)" />
                </g>
              )}

              {/* ── Mesh Nodes ──────────────────────────────────────── */}
              {liveNodes.map((node) => {
                const isSelected = node.id === selectedNodeId;
                const isCoordinator = node.role === "coordinator";
                const isRouter = node.role === "router";
                const isEndDevice = node.role === "end_device";
                const isFailed = Boolean(node.failed);

                return (
                  <g
                    key={node.id}
                    transform={`translate(${node.x}, ${node.y})`}
                    className="cursor-pointer outline-none"
                    tabIndex={0}
                    role="button"
                    aria-label={`${node.label} (${node.role})${isFailed ? " - Failed" : ""}`}
                    aria-pressed={isSelected}
                    onPointerDown={(e) => handlePointerDown(node.id, e)}
                    onMouseEnter={() => setHoveredNodeId(node.id)}
                    onMouseLeave={() => setHoveredNodeId(null)}
                    onClick={() => {
                      setSelectedNodeId(node.id);
                      if (isEndDevice) setPacketSourceId(node.id);
                    }}
                    onKeyDown={(e) => handleNodeKeyDown(node.id, e)}
                  >
                    {/* Node Selection Ring */}
                    {isSelected && (
                      <circle
                        r="24"
                        fill="none"
                        stroke="var(--accent)"
                        strokeWidth="1"
                        strokeDasharray="3 3"
                        opacity="0.8"
                      />
                    )}

                    {/* 1. COORDINATOR / GATEWAY NODE */}
                    {isCoordinator && (
                      <g>
                        {/* Outer concentric broadcast ring */}
                        <circle
                          r="18"
                          fill="var(--surface)"
                          stroke="var(--accent)"
                          strokeWidth="2"
                        />
                        <circle
                          r="13"
                          fill="var(--accent-dim)"
                          stroke="var(--accent)"
                          strokeWidth="1"
                        />
                        {/* Gateway Broadcast Antenna Icon */}
                        <path
                          d="M -5 3 L 0 -5 L 5 3 M 0 -5 L 0 5 M -3 0 L 3 0"
                          stroke="var(--ink)"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          fill="none"
                        />
                      </g>
                    )}

                    {/* 2. ROUTER NODE (Rotated Diamond Shape) */}
                    {isRouter && (
                      <g
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleRouterFailure(node.id);
                        }}
                      >
                        {/* Diamond base polygon */}
                        <polygon
                          points="0,-16 16,0 0,16 -16,0"
                          fill={isFailed ? "var(--bg)" : "var(--surface)"}
                          stroke={
                            isFailed
                              ? "var(--status-weak)"
                              : isSelected
                              ? "var(--accent)"
                              : "var(--ink)"
                          }
                          strokeWidth={isFailed ? "1.5" : "2"}
                          strokeDasharray={isFailed ? "3 3" : "none"}
                        />

                        {isFailed ? (
                          /* Failed / Offline Warning Cross */
                          <g stroke="var(--status-weak)" strokeWidth="1.75" strokeLinecap="round">
                            <line x1="-5" y1="-5" x2="5" y2="5" />
                            <line x1="5" y1="-5" x2="-5" y2="5" />
                          </g>
                        ) : (
                          /* Router Relay Arrows Glyph */
                          <g stroke="var(--accent)" strokeWidth="1.25" fill="none">
                            <path d="M -6 -2 L 6 -2 M 3 -5 L 6 -2 L 3 1" />
                            <path d="M 6 2 L -6 2 M -3 -1 L -6 2 L -3 5" />
                          </g>
                        )}
                      </g>
                    )}

                    {/* 3. END DEVICE NODE (Circle with Battery Bar) */}
                    {isEndDevice && (
                      <g>
                        <circle
                          r="14"
                          fill="var(--surface)"
                          stroke={isSelected ? "var(--accent)" : "var(--ink)"}
                          strokeWidth="1.75"
                        />
                        {/* Sensor Probe Dot */}
                        <circle r="4" fill="var(--accent)" />

                        {/* Mini Battery Charge Glyphs */}
                        <rect
                          x="-6"
                          y="18"
                          width="12"
                          height="4"
                          rx="1"
                          fill="var(--bg)"
                          stroke="var(--border)"
                          strokeWidth="0.75"
                        />
                        <rect
                          x="-5"
                          y="19"
                          width={(10 * node.batteryPct) / 100}
                          height="2"
                          fill={
                            node.batteryPct > 50
                              ? "var(--status-strong)"
                              : "var(--status-moderate)"
                          }
                        />
                      </g>
                    )}

                    {/* Node Text Labels */}
                    <g transform="translate(0, -22)">
                      <rect
                        x="-40"
                        y="-10"
                        width="80"
                        height="13"
                        rx="2"
                        fill="var(--bg)"
                        fillOpacity="0.85"
                        stroke="var(--border)"
                        strokeWidth="0.5"
                      />
                      <text
                        x="0"
                        y="-1"
                        textAnchor="middle"
                        fill={isFailed ? "var(--status-weak)" : "var(--ink)"}
                        fontSize="8.5"
                        fontFamily="monospace"
                        fontWeight="500"
                      >
                        {isFailed ? `[FAIL] ${node.label}` : node.label}
                      </text>
                    </g>

                    {/* Router click-to-fail helper badge */}
                    {isRouter && (
                      <text
                        x="0"
                        y="28"
                        textAnchor="middle"
                        fill={isFailed ? "var(--status-weak)" : "var(--muted)"}
                        fontSize="7"
                        fontFamily="monospace"
                      >
                        {isFailed ? "Click to restore" : "Click to fail"}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* ── Canvas Controls & Legend Bar ─────────────────────────── */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-bg border border-border rounded-[var(--radius-control)] text-xs font-mono">
            {/* Color Code Legend */}
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--status-strong)] inline-block" />
                <span className="text-muted">Strong (&gt; -75 dBm)</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--status-moderate)] inline-block" />
                <span className="text-muted">Moderate (-75 to -95 dBm)</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--status-weak)] inline-block" />
                <span className="text-muted">Weak / Offline (&le; Sens)</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-4 h-0.5 bg-accent inline-block" />
                <span className="text-accent font-semibold">Active Route</span>
              </span>
            </div>

            {/* Test Packet Action Button */}
            <div className="flex items-center gap-2">
              <label htmlFor="source-node-select" className="text-muted sr-only">
                Source device
              </label>
              <select
                id="source-node-select"
                value={packetSourceId}
                onChange={(e) => setPacketSourceId(e.target.value)}
                className="bg-surface text-ink text-xs border border-border rounded-[var(--radius-control)] px-2 py-1 font-mono focus:border-accent"
              >
                {liveNodes
                  .filter((n) => n.role === "end_device")
                  .map((n) => (
                    <option key={n.id} value={n.id}>
                      Src: {n.label}
                    </option>
                  ))}
              </select>

              <button
                type="button"
                onClick={handleSendPacket}
                disabled={isTransmitting}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-accent text-bg font-mono font-semibold rounded-[var(--radius-control)] hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                <svg
                  className="w-3.5 h-3.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                {isTransmitting ? "Transmitting..." : "Send Test Telemetry Packet"}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Node Details & Friis Formula Inspector (4 cols on lg) */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Selected Node Telemetry Card */}
          <div className="bg-bg border border-border rounded-[var(--radius-panel)] p-4 text-xs font-mono">
            <div className="flex items-center justify-between pb-2 mb-3 border-b border-border">
              <span className="text-muted uppercase tracking-wider">Node Telemetry</span>
              <span
                className={`px-2 py-0.5 rounded-[var(--radius-control)] text-[10px] font-semibold ${
                  selectedNode.failed
                    ? "bg-[var(--status-weak)] text-bg"
                    : selectedNode.role === "coordinator"
                    ? "bg-accent text-bg"
                    : "bg-surface text-ink border border-border"
                }`}
              >
                {selectedNode.failed
                  ? "OFFLINE"
                  : selectedNode.role.toUpperCase()}
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex justify-between">
                <span className="text-muted">Label:</span>
                <span className="text-ink font-semibold">{selectedNode.label}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Coordinates:</span>
                <span className="text-ink">
                  ({selectedNode.x}m, {selectedNode.y}m)
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Battery Reserve:</span>
                <span className="text-ink">{selectedNode.batteryPct}%</span>
              </div>

              {selectedNode.role === "router" && (
                <div className="pt-2 mt-1 border-t border-border flex items-center justify-between">
                  <span className="text-muted">Hardware State:</span>
                  <button
                    type="button"
                    onClick={() => toggleRouterFailure(selectedNode.id)}
                    className={`px-2 py-1 rounded-[var(--radius-control)] text-xs font-semibold border ${
                      selectedNode.failed
                        ? "bg-[var(--status-weak)] text-bg border-[var(--status-weak)]"
                        : "bg-surface text-accent border-accent hover:bg-accent-dim"
                    }`}
                  >
                    {selectedNode.failed ? "Restore Router" : "Simulate Failure"}
                  </button>
                </div>
              )}
            </div>

            {/* Dynamic Route to Gateway */}
            <div className="mt-3 pt-3 border-t border-border">
              <span className="text-muted block mb-1">Active Multi-Hop Route:</span>
              {selectedNodeRoute?.reachable ? (
                <div className="flex flex-wrap items-center gap-1.5 text-xs text-accent">
                  {selectedNodeRoute.path.map((nodeId, idx) => {
                    const n = liveNodes.find((item) => item.id === nodeId);
                    const isLast = idx === selectedNodeRoute.path.length - 1;
                    return (
                      <React.Fragment key={nodeId}>
                        <span className="bg-surface px-2 py-0.5 rounded-[var(--radius-control)] border border-border text-ink">
                          {n?.label ?? nodeId}
                        </span>
                        {!isLast && <span className="text-muted">&rarr;</span>}
                      </React.Fragment>
                    );
                  })}
                </div>
              ) : (
                <span className="text-[var(--status-weak)]">
                  {selectedNodeRoute?.reason ?? "No path to Gateway"}
                </span>
              )}
            </div>
          </div>

          {/* Friis Transmission Formula Educational Card */}
          <div className="bg-bg border border-border rounded-[var(--radius-panel)] p-4 text-xs font-mono">
            <span className="text-accent uppercase tracking-wider block mb-2 font-semibold">
              Friis Free-Space Path Loss
            </span>
            <div className="bg-surface p-2.5 rounded-[var(--radius-control)] border border-border mb-3 leading-relaxed text-[11px]">
              <code>FSPL (dB) = 20&middot;log10(d) + 20&middot;log10(f) - 147.55</code>
              <br />
              <code>RSSI (dBm) = Ptx - FSPL</code>
            </div>

            <p className="text-muted text-[11px] leading-relaxed mb-3">
              Where <span className="text-ink">d</span> is distance (m),{" "}
              <span className="text-ink">f</span> is frequency ({currentTopology.frequencyMhz} MHz),
              and <span className="text-ink">Ptx</span> is transmit power (+
              {currentTopology.txPowerDbm} dBm).
            </p>

            {/* Direct Neighbor Links Table */}
            <span className="text-muted uppercase tracking-wider block mb-1.5 text-[10px]">
              Direct Links from {selectedNode.label}
            </span>
            <div
              tabIndex={0}
              role="region"
              aria-label={`Direct RF links from ${selectedNode.label}`}
              className="max-h-48 overflow-y-auto terminal-scroll border border-border rounded-[var(--radius-control)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
            >
              <table className="w-full text-left text-[11px]">
                <thead className="bg-surface text-muted sticky top-0 border-b border-border">
                  <tr>
                    <th scope="col" className="p-1.5 font-normal">Target</th>
                    <th scope="col" className="p-1.5 font-normal">Dist</th>
                    <th scope="col" className="p-1.5 font-normal">FSPL</th>
                    <th scope="col" className="p-1.5 font-normal">RSSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {selectedNodeLinks.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="p-2 text-center text-muted">
                        No active RF neighbors in range
                      </td>
                    </tr>
                  ) : (
                    selectedNodeLinks.map((link) => {
                      const otherId =
                        link.fromId === selectedNode.id ? link.toId : link.fromId;
                      const other = liveNodes.find((n) => n.id === otherId);
                      return (
                        <tr
                          key={`${link.fromId}-${link.toId}`}
                          className="hover:bg-surface/50"
                        >
                          <td className="p-1.5 text-ink truncate max-w-[80px]">
                            {other?.label ?? otherId}
                          </td>
                          <td className="p-1.5 text-muted">{link.distanceMeters}m</td>
                          <td className="p-1.5 text-muted">{link.fsplDbm}dB</td>
                          <td
                            className={`p-1.5 font-semibold ${
                              link.quality === "strong"
                                ? "text-[var(--status-strong)]"
                                : link.quality === "moderate"
                                ? "text-[var(--status-moderate)]"
                                : "text-[var(--status-weak)]"
                            }`}
                          >
                            {link.rssiDbm} dBm
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* ── Packet Transmission History & Hop Metrics ──────────────────── */}
      <div className="mt-6 pt-5 border-t border-border">
        <div className="flex items-center justify-between mb-3">
          <span className="font-mono text-xs text-accent uppercase tracking-wider">
            Packet Routing Hop Log &bull; Self-Healing Trace
          </span>
          <span className="text-muted text-xs font-mono">
            {hopHistory.length} test frame{hopHistory.length === 1 ? "" : "s"} logged
          </span>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-label="Packet routing hop log and self-healing trace"
          className="overflow-x-auto terminal-scroll border border-border rounded-[var(--radius-panel)] bg-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
        >
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-surface text-muted border-b border-border">
              <tr>
                <th scope="col" className="p-2.5 font-normal">Packet ID</th>
                <th scope="col" className="p-2.5 font-normal">Timestamp</th>
                <th scope="col" className="p-2.5 font-normal">Source Node</th>
                <th scope="col" className="p-2.5 font-normal">Routing Path Hops</th>
                <th scope="col" className="p-2.5 font-normal">Min Link RSSI</th>
                <th scope="col" className="p-2.5 font-normal">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {hopHistory.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-muted">
                    No packet simulations recorded yet. Click &ldquo;Send Test Telemetry Packet&rdquo; above.
                  </td>
                </tr>
              ) : (
                hopHistory.map((entry) => (
                  <tr key={entry.id} className="hover:bg-surface/40">
                    <td className="p-2.5 text-accent">{entry.id}</td>
                    <td className="p-2.5 text-muted">{entry.timestamp}</td>
                    <td className="p-2.5 text-ink">{entry.sourceLabel}</td>
                    <td className="p-2.5 text-muted">
                      {entry.pathLabels.join(" → ")}
                    </td>
                    <td className="p-2.5">
                      {entry.minRssiDbm === -999 ? (
                        <span className="text-muted">N/A</span>
                      ) : (
                        <span
                          className={
                            entry.minRssiDbm > -75
                              ? "text-[var(--status-strong)]"
                              : entry.minRssiDbm > -95
                              ? "text-[var(--status-moderate)]"
                              : "text-[var(--status-weak)]"
                          }
                        >
                          {entry.minRssiDbm.toFixed(1)} dBm
                        </span>
                      )}
                    </td>
                    <td className="p-2.5">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-[var(--radius-control)] text-[10px] font-semibold ${
                          entry.status === "delivered"
                            ? "bg-[var(--status-strong)] text-bg"
                            : "bg-[var(--status-weak)] text-bg"
                        }`}
                      >
                        {entry.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
