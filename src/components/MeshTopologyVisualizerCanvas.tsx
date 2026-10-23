"use client";

import React, { useState, useMemo, useRef, useCallback } from "react";
import meshTopologiesData from "@/content/mesh-topologies.json";
import {
  type MeshTopologyPreset,
  type NodePositionState,
  type LinkCalculation,
  type HopLogEntry,
  calculateFSPL,
  calculateRSSI,
  evaluateLinkQuality,
} from "./MeshTopologyVisualizer";

import { useReducedMotion } from "@/src/hooks/useReducedMotion";

function initNodesState(preset: MeshTopologyPreset): Record<string, NodePositionState> {
  const s: Record<string, NodePositionState> = {};
  for (const n of preset.nodes) s[n.id] = { x: n.x, y: n.y, failed: false };
  return s;
}

export default function MeshTopologyVisualizerCanvas() {
  const topologies = meshTopologiesData as MeshTopologyPreset[];
  const prefersReduced = useReducedMotion();

  const [selectedTopologyId, setSelectedTopologyId] = useState<string>(
    topologies[0]?.id ?? "smart-agriculture-mesh",
  );

  const currentTopology = useMemo(
    () => topologies.find((t) => t.id === selectedTopologyId) ?? topologies[0],
    [topologies, selectedTopologyId],
  );

  const [nodesState, setNodesState] = useState<Record<string, NodePositionState>>(() =>
    initNodesState(currentTopology),
  );
  const [selectedNodeId, setSelectedNodeId] = useState<string>("node-3");
  const [packetSourceId, setPacketSourceId] = useState<string>("node-3");
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [healingNotice, setHealingNotice] = useState<string | null>(null);
  const [isTransmitting, setIsTransmitting] = useState(false);
  const [packetPosition, setPacketPosition] = useState<{ x: number; y: number } | null>(null);
  const [hopHistory, setHopHistory] = useState<HopLogEntry[]>([]);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);

  const dragStartRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    nodeStartX: number;
    nodeStartY: number;
  } | null>(null);

  const svgCanvasRef = useRef<SVGSVGElement | null>(null);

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

  const liveNodes = useMemo(() => {
    return currentTopology.nodes.map((n) => {
      const s = nodesState[n.id];
      return {
        ...n,
        x: s ? s.x : n.x,
        y: s ? s.y : n.y,
        failed: s ? Boolean(s.failed) : false,
      };
    });
  }, [currentTopology, nodesState]);

  const linkCalculations = useMemo(() => {
    const links: LinkCalculation[] = [];
    const n = liveNodes.length;

    for (let i = 0; i < n; i += 1) {
      for (let j = i + 1; j < n; j += 1) {
        const a = liveNodes[i], b = liveNodes[j];
        if (a.role === "end_device" && b.role === "end_device") continue;

        const distanceMeters = Number(Math.hypot(b.x - a.x, b.y - a.y).toFixed(1));
        const fsplDbm = calculateFSPL(distanceMeters, currentTopology.frequencyMhz);
        const rssiDbm = calculateRSSI(currentTopology.txPowerDbm, fsplDbm);
        const quality = evaluateLinkQuality(rssiDbm, currentTopology.rxSensitivityDbm);

        links.push({
          fromId: a.id,
          toId: b.id,
          fromLabel: a.label,
          toLabel: b.label,
          distanceMeters,
          fsplDbm,
          rssiDbm,
          quality,
          isValidLink: !a.failed && !b.failed && quality !== "out_of_range",
        });
      }
    }
    return links;
  }, [liveNodes, currentTopology]);

  const routingTable = useMemo(() => {
    const gateway = liveNodes.find((n) => n.role === "coordinator");
    const routes: Record<
      string,
      {
        path: string[];
        links: LinkCalculation[];
        reachable: boolean;
        bottleneckRssiDbm: number;
        reason?: string;
      }
    > = {};

    if (!gateway) return routes;

    const adj: Record<string, Array<{ toId: string; link: LinkCalculation; weight: number }>> = {};
    for (const node of liveNodes) adj[node.id] = [];

    for (const link of linkCalculations) {
      if (!link.isValidLink) continue;
      const weight = 100 + link.fsplDbm;
      adj[link.fromId].push({ toId: link.toId, link, weight });
      adj[link.toId].push({ toId: link.fromId, link, weight });
    }

    for (const source of liveNodes) {
      if (source.id === gateway.id) {
        routes[source.id] = { path: [gateway.id], links: [], reachable: true, bottleneckRssiDbm: 0 };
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
        if (u === null || u === gateway.id || minDist === Infinity) break;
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
        const minRssi = links.reduce((m, l) => Math.min(m, l.rssiDbm), Infinity);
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

  const activeRouteLinkKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const route of Object.values(routingTable)) {
      if (!route.reachable || route.path.length < 2) continue;
      for (let i = 0; i < route.path.length - 1; i += 1) {
        keys.add(`${route.path[i]}--${route.path[i + 1]}`);
        keys.add(`${route.path[i + 1]}--${route.path[i]}`);
      }
    }
    return keys;
  }, [routingTable]);

  const toggleRouterFailure = useCallback((nodeId: string) => {
    setNodesState((prev) => {
      const c = prev[nodeId];
      if (!c) return prev;
      const nextFailed = !c.failed;
      const targetNode = liveNodes.find((n) => n.id === nodeId);
      const label = targetNode?.label ?? nodeId;
      setHealingNotice(
        nextFailed
          ? `Self-healing triggered: Router "${label}" toggled OFFLINE. Mesh dynamically discovering alternate multi-hop route.`
          : `Router "${label}" restored to ONLINE. Mesh re-evaluating optimal path metrics.`,
      );
      return { ...prev, [nodeId]: { ...c, failed: nextFailed } };
    });
  }, [liveNodes]);

  const handleResetTopology = useCallback(() => {
    setNodesState(initNodesState(currentTopology));
    setHealingNotice("All node coordinates and router states restored to preset default.");
    setIsTransmitting(false);
    setPacketPosition(null);
  }, [currentTopology]);

  const handlePointerDown = useCallback((nodeId: string, e: React.PointerEvent) => {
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
  }, [nodesState]);

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!draggingNodeId || !dragStartRef.current || !svgCanvasRef.current) return;
    const rect = svgCanvasRef.current.getBoundingClientRect();
    const sx = 480 / (rect.width || 1), sy = 300 / (rect.height || 1);
    const x = Math.round(Math.max(35, Math.min(445, dragStartRef.current.nodeStartX + (e.clientX - dragStartRef.current.startX) * sx)));
    const y = Math.round(Math.max(35, Math.min(265, dragStartRef.current.nodeStartY + (e.clientY - dragStartRef.current.startY) * sy)));
    setNodesState(p => p[draggingNodeId] ? { ...p, [draggingNodeId]: { ...p[draggingNodeId], x, y } } : p);
  }, [draggingNodeId]);

  const handlePointerUp = useCallback((e: React.PointerEvent) => {
    if (draggingNodeId && dragStartRef.current) {
      try {
        (e.currentTarget as Element).releasePointerCapture(dragStartRef.current.pointerId);
      } catch {
        /* no-op */
      }
    }
    setDraggingNodeId(null);
    dragStartRef.current = null;
  }, [draggingNodeId]);

  const handleNodeKeyDown = useCallback((nodeId: string, e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      if (liveNodes.find((n) => n.id === nodeId)?.role === "router") {
        e.preventDefault();
        toggleRouterFailure(nodeId);
      }
      return;
    }
    const step = e.shiftKey ? 20 : 10;
    const dx = e.key === "ArrowLeft" ? -step : e.key === "ArrowRight" ? step : 0;
    const dy = e.key === "ArrowUp" ? -step : e.key === "ArrowDown" ? step : 0;
    if (!dx && !dy) return;
    e.preventDefault();
    setNodesState(p => {
      const c = p[nodeId];
      return c ? { ...p, [nodeId]: { ...c, x: Math.max(35, Math.min(445, c.x + dx)), y: Math.max(35, Math.min(265, c.y + dy)) } } : p;
    });
  }, [liveNodes, toggleRouterFailure]);

  const handleSendPacket = useCallback(() => {
    if (isTransmitting) return;
    const sourceNode = liveNodes.find((n) => n.id === packetSourceId);
    const route = routingTable[packetSourceId];
    if (!sourceNode || !route) return;

    const timeStr = new Date().toTimeString().split(" ")[0] ?? "12:00:00";

    const recordHop = (status: "delivered" | "dropped", hops: number, notes: string) => {
      setHopHistory((prev) => [
        {
          id: `pkt-${Date.now().toString().slice(-4)}`,
          timestamp: timeStr,
          sourceLabel: sourceNode.label,
          pathLabels: status === "delivered" ? route.path.map((id) => liveNodes.find((n) => n.id === id)?.label ?? id) : [sourceNode.label],
          hopCount: hops,
          minRssiDbm: status === "delivered" ? route.bottleneckRssiDbm : -999,
          status,
          notes,
        },
        ...prev.slice(0, 9),
      ]);
    };

    if (!route.reachable || route.path.length < 2) {
      recordHop("dropped", 0, route.reason || "Orphaned end device — no surviving route to Gateway.");
      setHealingNotice(`Packet transmission dropped: ${sourceNode.label} has no path to Gateway.`);
      return;
    }

    const pathNodes = route.path.map((id) => liveNodes.find((n) => n.id === id)!);
    setIsTransmitting(true);

    if (prefersReduced) {
      setIsTransmitting(false);
      recordHop("delivered", route.path.length - 1, `Delivered via ${route.path.length - 1} hops (Bottleneck RSSI: ${route.bottleneckRssiDbm.toFixed(1)} dBm).`);
      setHealingNotice(`Telemetry packet delivered to Gateway in ${route.path.length - 1} hops without motion.`);
      return;
    }

    let currentHop = 0;
    const totalHops = pathNodes.length - 1;
    setPacketPosition({ x: pathNodes[0].x, y: pathNodes[0].y });

    const animateHop = () => {
      if (currentHop >= totalHops) {
        setIsTransmitting(false);
        setPacketPosition(null);
        recordHop("delivered", totalHops, `Successfully delivered to Gateway via ${totalHops} hops.`);
        setHealingNotice(`Telemetry packet delivered to Gateway in ${totalHops} hops.`);
        return;
      }

      const fromNode = pathNodes[currentHop];
      const toNode = pathNodes[currentHop + 1];
      const start = performance.now();

      const step = (nowTime: number) => {
        const progress = Math.min(1, (nowTime - start) / 450);
        setPacketPosition({
          x: fromNode.x + (toNode.x - fromNode.x) * progress,
          y: fromNode.y + (toNode.y - fromNode.y) * progress,
        });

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

  const selectedNode = useMemo(
    () => liveNodes.find((n) => n.id === selectedNodeId) ?? liveNodes[0],
    [liveNodes, selectedNodeId],
  );

  const selectedNodeRoute = useMemo(
    () => routingTable[selectedNodeId],
    [routingTable, selectedNodeId],
  );

  const selectedNodeLinks = useMemo(
    () => linkCalculations.filter((l) => l.fromId === selectedNodeId || l.toId === selectedNodeId),
    [linkCalculations, selectedNodeId],
  );

  return (
    <div className="w-full bg-surface border border-border rounded-[var(--radius-panel)] p-4 sm:p-6 text-ink">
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

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          {[
            { label: "CARRIER FREQ", val: `${currentTopology.frequencyMhz} MHz`, color: "text-ink" },
            { label: "TX POWER (Ptx)", val: `+${currentTopology.txPowerDbm} dBm`, color: "text-accent" },
            { label: "RX SENSITIVITY", val: `${currentTopology.rxSensitivityDbm} dBm`, color: "text-ink" },
          ].map((b) => (
            <div key={b.label} className="bg-bg border border-border px-2.5 py-1.5 rounded-[var(--radius-control)]">
              <span className="text-muted block text-[10px]">{b.label}</span>
              <span className={`${b.color} font-semibold`}>{b.val}</span>
            </div>
          ))}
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

      <p className="text-muted text-xs sm:text-sm mt-3 mb-4 max-w-[var(--measure)]">
        {currentTopology.description}
      </p>

      {healingNotice && (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 p-3 bg-bg border border-accent rounded-[var(--radius-control)] flex items-start gap-2.5 text-xs animate-fade"
        >
          <svg className="w-4 h-4 text-accent shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 2v4M4.93 4.93l2.83 2.83M2 12h4m13.07 7.07-2.83-2.83M12 22v-4m7.07-2.83-2.83-2.83M22 12h-4m-1.07-7.07-2.83 2.83" />
          </svg>
          <span className="text-ink leading-relaxed font-mono">{healingNotice}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs font-mono text-muted">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-2 h-2 rounded-full bg-accent" />
              Interactive RF Mesh Canvas (Drag nodes &bull; Click router to toggle fail)
            </span>
            <span>Scale: 1 unit = 1 meter</span>
          </div>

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
                <pattern id="meshGrid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="var(--border)" strokeWidth="0.5" strokeOpacity="0.4" />
                  <circle cx="0" cy="0" r="0.8" fill="var(--muted)" fillOpacity="0.4" />
                </pattern>
              </defs>

              <rect width="480" height="300" fill="url(#meshGrid)" />

              {[100, 200, 300, 400].map((m) => (
                <text key={`x-${m}`} x={m} y="292" fill="var(--muted)" fontSize="8" fontFamily="monospace" opacity="0.6">{m}m</text>
              ))}
              {[100, 200].map((m) => (
                <text key={`y-${m}`} x="6" y={m} fill="var(--muted)" fontSize="8" fontFamily="monospace" opacity="0.6">{m}m</text>
              ))}

              {linkCalculations.map((link) => {
                const a = liveNodes.find((n) => n.id === link.fromId);
                const b = liveNodes.find((n) => n.id === link.toId);
                if (!a || !b) return null;

                const active = activeRouteLinkKeys.has(`${link.fromId}--${link.toId}`);
                const hov = hoveredNodeId === link.fromId || hoveredNodeId === link.toId;
                const strokeColor = !link.isValidLink ? "var(--status-weak)" : active ? "var(--accent)" : link.quality === "strong" ? "var(--status-strong)" : link.quality === "moderate" ? "var(--status-moderate)" : "var(--status-weak)";
                const strokeDash = !link.isValidLink ? "3 4" : active ? "none" : link.quality === "moderate" ? "4 3" : link.quality === "weak" ? "2 3" : "none";

                return (
                  <g key={`${link.fromId}-${link.toId}`}>
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke={strokeColor}
                      strokeWidth={active ? 2.5 : 1.25}
                      strokeDasharray={strokeDash}
                      strokeOpacity={active ? 1 : !link.isValidLink ? 0.2 : hov ? 0.9 : 0.45}
                      className="transition-colors duration-[var(--dur-base)]"
                    />

                    {(active || hov) && (
                      <g transform={`translate(${(a.x + b.x) / 2}, ${(a.y + b.y) / 2})`}>
                        <rect x="-28" y="-9" width="56" height="18" rx="2" fill="var(--surface)" stroke={active ? "var(--accent)" : "var(--border)"} strokeWidth="1" />
                        <text x="0" y="3" textAnchor="middle" fill={active ? "var(--ink)" : "var(--muted)"} fontSize="7.5" fontFamily="monospace" fontWeight="bold">
                          {link.distanceMeters}m &bull; {link.rssiDbm}dBm
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {isTransmitting && packetPosition && (
                <g transform={`translate(${packetPosition.x}, ${packetPosition.y})`}>
                  <circle r="6" fill="var(--ink)" stroke="var(--accent)" strokeWidth="2" className="animate-pulse" />
                  <circle r="2.5" fill="var(--accent)" />
                </g>
              )}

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
                    {isSelected && (
                      <circle r="24" fill="none" stroke="var(--accent)" strokeWidth="1" strokeDasharray="3 3" opacity="0.8" />
                    )}

                    {isCoordinator && (
                      <g>
                        <circle r="18" fill="var(--surface)" stroke="var(--accent)" strokeWidth="2" />
                        <circle r="13" fill="var(--accent-dim)" stroke="var(--accent)" strokeWidth="1" />
                        <path d="M-5 3L0-5L5 3M0-5V5M-3 0H3" stroke="var(--ink)" strokeWidth="1.5" strokeLinecap="round" fill="none" />
                      </g>
                    )}

                    {isRouter && (
                      <g onClick={(e) => { e.stopPropagation(); toggleRouterFailure(node.id); }}>
                        <polygon
                          points="0,-16 16,0 0,16 -16,0"
                          fill={isFailed ? "var(--bg)" : "var(--surface)"}
                          stroke={isFailed ? "var(--status-weak)" : isSelected ? "var(--accent)" : "var(--ink)"}
                          strokeWidth={isFailed ? "1.5" : "2"}
                          strokeDasharray={isFailed ? "3 3" : "none"}
                        />
                        {isFailed ? (
                          <path d="M-5-5L5 5M5-5L-5 5" stroke="var(--status-weak)" strokeWidth="1.75" strokeLinecap="round" />
                        ) : (
                          <path d="M-6-2H6M3-5L6-2L3 1M6 2H-6M-3-1L-6 2L-3 5" stroke="var(--accent)" strokeWidth="1.25" fill="none" />
                        )}
                      </g>
                    )}

                    {isEndDevice && (
                      <g>
                        <circle r="14" fill="var(--surface)" stroke={isSelected ? "var(--accent)" : "var(--ink)"} strokeWidth="1.75" />
                        <circle r="4" fill="var(--accent)" />
                        <rect x="-6" y="18" width="12" height="4" rx="1" fill="var(--bg)" stroke="var(--border)" strokeWidth="0.75" />
                        <rect x="-5" y="19" width={(10 * node.batteryPct) / 100} height="2" fill={node.batteryPct > 50 ? "var(--status-strong)" : "var(--status-moderate)"} />
                      </g>
                    )}

                    <g transform="translate(0, -22)">
                      <rect x="-40" y="-10" width="80" height="13" rx="2" fill="var(--bg)" fillOpacity="0.85" stroke="var(--border)" strokeWidth="0.5" />
                      <text x="0" y="-1" textAnchor="middle" fill={isFailed ? "var(--status-weak)" : "var(--ink)"} fontSize="8.5" fontFamily="monospace" fontWeight="500">
                        {isFailed ? `[FAIL] ${node.label}` : node.label}
                      </text>
                    </g>

                    {isRouter && (
                      <text x="0" y="28" textAnchor="middle" fill={isFailed ? "var(--status-weak)" : "var(--muted)"} fontSize="7" fontFamily="monospace">
                        {isFailed ? "Click to restore" : "Click to fail"}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-bg border border-border rounded-[var(--radius-control)] text-xs font-mono">
            <div className="flex flex-wrap items-center gap-4">
              {[
                { color: "bg-[var(--status-strong)]", label: "Strong (> -75 dBm)" },
                { color: "bg-[var(--status-moderate)]", label: "Moderate (-75 to -95 dBm)" },
                { color: "bg-[var(--status-weak)]", label: "Weak / Offline (≤ Sens)" },
              ].map((item) => (
                <span key={item.label} className="flex items-center gap-1.5 text-muted">
                  <span className={`w-2.5 h-2.5 rounded-full ${item.color} inline-block`} />
                  {item.label}
                </span>
              ))}
              <span className="flex items-center gap-1.5 text-accent font-semibold">
                <span className="w-4 h-0.5 bg-accent inline-block" />
                Active Route
              </span>
            </div>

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
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                {isTransmitting ? "Transmitting..." : "Send Test Telemetry Packet"}
              </button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 flex flex-col gap-4">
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
                {selectedNode.failed ? "OFFLINE" : selectedNode.role.toUpperCase()}
              </span>
            </div>

            <div className="flex flex-col gap-2">
              {[
                { label: "Label:", val: selectedNode.label, bold: true },
                { label: "Coordinates:", val: `(${selectedNode.x}m, ${selectedNode.y}m)` },
                { label: "Battery Reserve:", val: `${selectedNode.batteryPct}%` },
              ].map((row) => (
                <div key={row.label} className="flex justify-between">
                  <span className="text-muted">{row.label}</span>
                  <span className={`text-ink ${row.bold ? "font-semibold" : ""}`}>{row.val}</span>
                </div>
              ))}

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

          <div className="bg-bg border border-border rounded-[var(--radius-panel)] p-4 text-xs font-mono">
            <span className="text-accent uppercase tracking-wider block mb-2 font-semibold">
              Friis Free-Space Path Loss
            </span>
            <div className="bg-surface p-2.5 rounded-[var(--radius-control)] border border-border mb-3 leading-relaxed text-[11px]">
              <code>FSPL = 20&middot;log10(d) + 20&middot;log10(f) - 147.55</code>
              <br />
              <code>RSSI = Ptx - FSPL</code>
            </div>

            <p className="text-muted text-[11px] leading-relaxed mb-3">
              d = distance (m), f = {currentTopology.frequencyMhz} MHz, Ptx = +{currentTopology.txPowerDbm} dBm.
            </p>

            <span className="text-muted uppercase tracking-wider block mb-1.5 text-[10px]">
              Direct Links ({selectedNode.label})
            </span>
            <div tabIndex={0} role="region" aria-label={`Direct RF links from ${selectedNode.label}`} className="max-h-48 overflow-y-auto terminal-scroll border border-border rounded-[var(--radius-control)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent">
              <table className="w-full text-left text-[11px]">
                <thead className="bg-surface text-muted sticky top-0 border-b border-border">
                  <tr>{["Target", "Dist", "FSPL", "RSSI"].map(h => <th key={h} scope="col" className="p-1.5 font-normal">{h}</th>)}</tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {!selectedNodeLinks.length ? (
                    <tr><td colSpan={4} className="p-2 text-center text-muted">No active RF neighbors in range</td></tr>
                  ) : selectedNodeLinks.map((l) => {
                    const other = liveNodes.find((n) => n.id === (l.fromId === selectedNode.id ? l.toId : l.fromId));
                    const q = l.quality === "strong" ? "text-[var(--status-strong)]" : l.quality === "moderate" ? "text-[var(--status-moderate)]" : "text-[var(--status-weak)]";
                    return (
                      <tr key={`${l.fromId}-${l.toId}`} className="hover:bg-surface/50">
                        <td className="p-1.5 text-ink truncate max-w-[80px]">{other?.label ?? l.toId}</td>
                        <td className="p-1.5 text-muted">{l.distanceMeters}m</td>
                        <td className="p-1.5 text-muted">{l.fsplDbm}dB</td>
                        <td className={`p-1.5 font-semibold ${q}`}>{l.rssiDbm} dBm</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 pt-5 border-t border-border">
        <div className="flex items-center justify-between mb-3">
          <span className="font-mono text-xs text-accent uppercase tracking-wider">
            Packet Routing Hop Log &bull; Self-Healing Trace
          </span>
          <span className="text-muted text-xs font-mono">{hopHistory.length} logged</span>
        </div>
        <div tabIndex={0} role="region" aria-label="Packet routing hop log and self-healing trace" className="overflow-x-auto terminal-scroll border border-border rounded-[var(--radius-panel)] bg-bg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent">
          <table className="w-full text-left text-xs font-mono">
            <thead className="bg-surface text-muted border-b border-border">
              <tr>{["Packet ID", "Time", "Source", "Hops", "Min RSSI", "Status"].map(h => <th key={h} scope="col" className="p-2.5 font-normal">{h}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border">
              {!hopHistory.length ? (
                <tr><td colSpan={6} className="p-4 text-center text-muted">No packet simulations recorded yet. Click &ldquo;Send Test Telemetry Packet&rdquo;.</td></tr>
              ) : hopHistory.map((e) => (
                <tr key={e.id} className="hover:bg-surface/40">
                  <td className="p-2.5 text-accent">{e.id}</td>
                  <td className="p-2.5 text-muted">{e.timestamp}</td>
                  <td className="p-2.5 text-ink">{e.sourceLabel}</td>
                  <td className="p-2.5 text-muted">{e.pathLabels.join(" → ")}</td>
                  <td className={`p-2.5 ${e.minRssiDbm === -999 ? "text-muted" : e.minRssiDbm > -75 ? "text-[var(--status-strong)]" : e.minRssiDbm > -95 ? "text-[var(--status-moderate)]" : "text-[var(--status-weak)]"}`}>
                    {e.minRssiDbm === -999 ? "N/A" : `${e.minRssiDbm.toFixed(1)} dBm`}
                  </td>
                  <td className="p-2.5">
                    <span className={`inline-flex px-2 py-0.5 rounded-[var(--radius-control)] text-[10px] font-semibold ${e.status === "delivered" ? "bg-[var(--status-strong)]" : "bg-[var(--status-weak)]"} text-bg`}>
                      {e.status.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
