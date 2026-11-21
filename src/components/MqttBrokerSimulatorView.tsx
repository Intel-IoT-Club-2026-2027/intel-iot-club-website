"use client";

import React, { useState, useMemo, useCallback, useRef } from "react";
import mqttPresetsData from "@/content/mqtt-topics.json";
import { useReducedMotion } from "@/src/hooks/useReducedMotion";
import {
  type MqttQoS,
  type MqttPreset,
  type MqttMessage,
  type MqttSubscriber,
  type MqttTreeNode,
  validateTopicFilter,
  matchMqttTopic,
  buildTopicTree,
} from "./MqttBrokerSimulator";

interface LogEntry {
  id: string;
  timestamp: string;
  type: "PUB" | "ROUTE" | "SUB_RECV" | "RETAIN_STORE" | "RETAIN_DELIVER" | "INFO";
  clientOrNode: string;
  topic?: string;
  payload?: string;
  qos?: MqttQoS;
  retained?: boolean;
  packetId?: number;
  details: string;
}

interface HandshakePacket {
  id: number;
  label: string;
  from: "publisher" | "broker" | "subscriber";
  to: "publisher" | "broker" | "subscriber";
  direction: "pub-to-broker" | "broker-to-pub" | "broker-to-sub" | "sub-to-broker";
  yOffset: number;
  packetType: string;
  flags: string;
  description: string;
}

const DEFAULT_SUBSCRIBERS: MqttSubscriber[] = [
  {
    id: "sub-dashboard",
    name: "Campus Ops Dashboard",
    filter: "amrita/coimbatore/+/temperature",
    qos: 1,
    active: true,
    receivedCount: 0,
  },
  {
    id: "sub-timeseries",
    name: "InfluxDB Historian",
    filter: "amrita/coimbatore/#",
    qos: 0,
    active: true,
    receivedCount: 0,
  },
  {
    id: "sub-alert",
    name: "Power Alert Watchdog",
    filter: "amrita/coimbatore/lab-4/power",
    qos: 2,
    active: true,
    receivedCount: 0,
  },
  {
    id: "sub-security",
    name: "Gate Access Guard",
    filter: "amrita/coimbatore/gate-1/rfid",
    qos: 1,
    active: true,
    receivedCount: 0,
  },
];

export default function MqttBrokerSimulatorView() {
  const presets = mqttPresetsData as MqttPreset[];
  const prefersReduced = useReducedMotion();

  // Active Preset
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    presets[0]?.id ?? "amrita-campus-iot",
  );
  const currentPreset = useMemo(
    () => presets.find((p) => p.id === selectedPresetId) ?? presets[0],
    [presets, selectedPresetId],
  );

  // Broker State
  const [subscribers, setSubscribers] = useState<MqttSubscriber[]>(DEFAULT_SUBSCRIBERS);
  const [retainedStore, setRetainedStore] = useState<
    Record<string, { payload: string; qos: MqttQoS; timestamp: string }>
  >({});
  const [routedCount, setRoutedCount] = useState<number>(0);
  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: "log-init",
      timestamp: new Date().toLocaleTimeString(),
      type: "INFO",
      clientOrNode: "BROKER",
      details: "Virtual MQTT v3.1.1 broker initialized on virtual port 1883. Ready for pub/sub routing.",
    },
  ]);

  // Publisher Form State
  const [publishTopic, setPublishTopic] = useState<string>(
    currentPreset?.topics[0]?.path ?? "amrita/coimbatore/hall-1/temperature",
  );
  const [publishPayload, setPublishPayload] = useState<string>(
    currentPreset?.topics[0]?.example ?? "26.4",
  );
  const [publishQoS, setPublishQoS] = useState<MqttQoS>(1);
  const [publishRetain, setPublishRetain] = useState<boolean>(false);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);
  const [lastDeliveredSubIds, setLastDeliveredSubIds] = useState<string[]>([]);

  // Add Subscriber Form State
  const [newSubFilter, setNewSubFilter] = useState<string>("amrita/coimbatore/+/humidity");
  const [newSubName, setNewSubName] = useState<string>("Lab Monitor");
  const [newSubQoS, setNewSubQoS] = useState<MqttQoS>(1);
  const [filterValidationError, setFilterValidationError] = useState<string | null>(null);

  // Tree View State
  const [treeSearch, setTreeSearch] = useState<string>("");
  const [collapsedNodes, setCollapsedNodes] = useState<Record<string, boolean>>({});

  // Handshake Step State
  const [activeHandshakeStep, setActiveHandshakeStep] = useState<number | null>(null);
  const [selectedPacketInfo, setSelectedPacketInfo] = useState<HandshakePacket | null>(null);
  const [handshakeFilterQoS, setHandshakeFilterQoS] = useState<MqttQoS>(1);

  // Terminal Filter State
  const [terminalFilter, setTerminalFilter] = useState<string>("all");

  const packetCounterRef = useRef<number>(1001);

  // When switching preset, update default topic/payload
  const handlePresetChange = (newPresetId: string) => {
    setSelectedPresetId(newPresetId);
    const p = presets.find((preset) => preset.id === newPresetId);
    if (p && p.topics[0]) {
      setPublishTopic(p.topics[0].path);
      setPublishPayload(p.topics[0].example);
    }
    // Update default subscriber filter to match new preset namespace
    if (p && p.sampleSubscriptions[0]) {
      setNewSubFilter(p.sampleSubscriptions[0].filter);
    }
  };

  // Build the hierarchical topic tree
  const topicTree = useMemo(() => {
    return buildTopicTree(currentPreset.topics, retainedStore, subscribers);
  }, [currentPreset.topics, retainedStore, subscribers]);

  // Real-time validation of new subscription filter
  const filterValidation = useMemo(() => {
    const res = validateTopicFilter(newSubFilter);
    if (!res.valid) {
      return { valid: false, error: res.error, matchingTopics: [] };
    }
    const matchingTopics = currentPreset.topics
      .filter((t) => matchMqttTopic(newSubFilter, t.path))
      .map((t) => t.path);
    return { valid: true, error: null, matchingTopics };
  }, [newSubFilter, currentPreset.topics]);

  // Generate sequence packets for QoS Handshake
  const handshakePackets = useMemo<HandshakePacket[]>(() => {
    const qos = handshakeFilterQoS;
    if (qos === 0) {
      return [
        {
          id: 1,
          label: "PUBLISH (QoS 0)",
          from: "publisher",
          to: "broker",
          direction: "pub-to-broker",
          yOffset: 60,
          packetType: "PUBLISH (0x30)",
          flags: "DUP=0, QoS=0, RETAIN=" + (publishRetain ? "1" : "0"),
          description: "Publisher dispatches unacknowledged message to broker. Fire and forget.",
        },
        {
          id: 2,
          label: "PUBLISH (QoS 0)",
          from: "broker",
          to: "subscriber",
          direction: "broker-to-sub",
          yOffset: 120,
          packetType: "PUBLISH (0x30)",
          flags: "DUP=0, QoS=0, RETAIN=0",
          description: "Broker fans out payload to all matching subscribers without acknowledgment.",
        },
      ];
    } else if (qos === 1) {
      return [
        {
          id: 1,
          label: "PUBLISH (QoS 1, PacketID: 1042)",
          from: "publisher",
          to: "broker",
          direction: "pub-to-broker",
          yOffset: 55,
          packetType: "PUBLISH (0x32)",
          flags: "DUP=0, QoS=1, RETAIN=" + (publishRetain ? "1" : "0") + ", PacketId=1042",
          description: "Publisher sends message with unique packet identifier requiring PUBACK.",
        },
        {
          id: 2,
          label: "PUBACK (PacketID: 1042)",
          from: "broker",
          to: "publisher",
          direction: "broker-to-pub",
          yOffset: 105,
          packetType: "PUBACK (0x40)",
          flags: "PacketId=1042",
          description: "Broker confirms message receipt to publisher. Guaranteed at least once delivery.",
        },
        {
          id: 3,
          label: "PUBLISH (QoS 1, PacketID: 2042)",
          from: "broker",
          to: "subscriber",
          direction: "broker-to-sub",
          yOffset: 155,
          packetType: "PUBLISH (0x32)",
          flags: "DUP=0, QoS=1, PacketId=2042",
          description: "Broker delivers message to matching subscriber and awaits subscriber confirmation.",
        },
        {
          id: 4,
          label: "PUBACK (PacketID: 2042)",
          from: "subscriber",
          to: "broker",
          direction: "sub-to-broker",
          yOffset: 205,
          packetType: "PUBACK (0x40)",
          flags: "PacketId=2042",
          description: "Subscriber acknowledges receipt. Delivery cycle complete.",
        },
      ];
    } else {
      // QoS 2
      return [
        {
          id: 1,
          label: "PUBLISH (QoS 2, PacketID: 1099)",
          from: "publisher",
          to: "broker",
          direction: "pub-to-broker",
          yOffset: 50,
          packetType: "PUBLISH (0x34)",
          flags: "DUP=0, QoS=2, PacketId=1099",
          description: "Publisher begins 4-step handshake for guaranteed exactly-once delivery.",
        },
        {
          id: 2,
          label: "PUBREC (PacketID: 1099)",
          from: "broker",
          to: "publisher",
          direction: "broker-to-pub",
          yOffset: 90,
          packetType: "PUBREC (0x50)",
          flags: "PacketId=1099",
          description: "Broker acknowledges receipt and stores packet reference, awaiting PUBREL.",
        },
        {
          id: 3,
          label: "PUBREL (PacketID: 1099)",
          from: "publisher",
          to: "broker",
          direction: "pub-to-broker",
          yOffset: 130,
          packetType: "PUBREL (0x62)",
          flags: "PacketId=1099",
          description: "Publisher instructs broker to release message to downstream subscribers.",
        },
        {
          id: 4,
          label: "PUBCOMP (PacketID: 1099)",
          from: "broker",
          to: "publisher",
          direction: "broker-to-pub",
          yOffset: 170,
          packetType: "PUBCOMP (0x70)",
          flags: "PacketId=1099",
          description: "Broker confirms completion of the 4-step dual handshake with publisher.",
        },
        {
          id: 5,
          label: "PUBLISH (QoS 2, PacketID: 2099)",
          from: "broker",
          to: "subscriber",
          direction: "broker-to-sub",
          yOffset: 210,
          packetType: "PUBLISH (0x34)",
          flags: "DUP=0, QoS=2, PacketId=2099",
          description: "Broker delivers message downstream to subscriber with QoS 2 guarantee.",
        },
        {
          id: 6,
          label: "PUBREC (PacketID: 2099)",
          from: "subscriber",
          to: "broker",
          direction: "sub-to-broker",
          yOffset: 250,
          packetType: "PUBREC (0x50)",
          flags: "PacketId=2099",
          description: "Subscriber confirms receipt and awaits PUBREL from broker.",
        },
        {
          id: 7,
          label: "PUBREL (PacketID: 2099)",
          from: "broker",
          to: "subscriber",
          direction: "broker-to-sub",
          yOffset: 290,
          packetType: "PUBREL (0x62)",
          flags: "PacketId=2099",
          description: "Broker authorizes subscriber to process and commit payload.",
        },
        {
          id: 8,
          label: "PUBCOMP (PacketID: 2099)",
          from: "subscriber",
          to: "broker",
          direction: "sub-to-broker",
          yOffset: 330,
          packetType: "PUBCOMP (0x70)",
          flags: "PacketId=2099",
          description: "Subscriber confirms completion of the 4-step handshake. Exactly once delivery accomplished.",
        },
      ];
    }
  }, [handshakeFilterQoS, publishRetain]);

  // Execute publication
  const handlePublish = useCallback(() => {
    if (!publishTopic.trim()) return;

    // Validate that topic does not contain wildcards
    if (publishTopic.includes("+") || publishTopic.includes("#")) {
      alert("Publication topics cannot contain wildcard characters (+ or #). Only subscription filters allow wildcards.");
      return;
    }

    setIsPublishing(true);
    setHandshakeFilterQoS(publishQoS);
    const packetId = packetCounterRef.current++;
    const now = new Date();
    const timeStr = now.toLocaleTimeString();

    const msg: MqttMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      topic: publishTopic.trim(),
      payload: publishPayload,
      qos: publishQoS,
      retained: publishRetain,
      timestamp: timeStr,
      publisherId: "client-edge-node",
      packetId,
    };

    const newLogs: LogEntry[] = [];

    // 1. Log publisher dispatch
    newLogs.push({
      id: `log-${Date.now()}-pub`,
      timestamp: timeStr,
      type: "PUB",
      clientOrNode: "PUBLISHER",
      topic: msg.topic,
      payload: msg.payload,
      qos: msg.qos,
      retained: msg.retained,
      packetId: msg.packetId,
      details: `Client published payload to topic '${msg.topic}' [QoS ${msg.qos}${msg.retained ? ", RETAINED" : ""}]`,
    });

    // 2. Handle Retained Store
    if (publishRetain) {
      if (publishPayload.trim() === "") {
        // Empty payload clears retained message on topic (RFC MQTT v3.1.1)
        setRetainedStore((prev) => {
          const next = { ...prev };
          delete next[msg.topic];
          return next;
        });
        newLogs.push({
          id: `log-${Date.now()}-ret-clr`,
          timestamp: timeStr,
          type: "RETAIN_STORE",
          clientOrNode: "BROKER",
          topic: msg.topic,
          details: `Retained message for topic '${msg.topic}' cleared via empty payload.`,
        });
      } else {
        setRetainedStore((prev) => ({
          ...prev,
          [msg.topic]: {
            payload: msg.payload,
            qos: msg.qos,
            timestamp: timeStr,
          },
        }));
        newLogs.push({
          id: `log-${Date.now()}-ret`,
          timestamp: timeStr,
          type: "RETAIN_STORE",
          clientOrNode: "BROKER",
          topic: msg.topic,
          payload: msg.payload,
          qos: msg.qos,
          details: `Message stored in broker retained repository for topic '${msg.topic}'.`,
        });
      }
    }

    // 3. Match against active subscribers
    const matchingSubs = subscribers.filter((sub) => sub.active && matchMqttTopic(sub.filter, msg.topic));
    const matchingSubIds = matchingSubs.map((s) => s.id);
    setLastDeliveredSubIds(matchingSubIds);
    setRoutedCount((prev) => prev + matchingSubs.length);

    newLogs.push({
      id: `log-${Date.now()}-route`,
      timestamp: timeStr,
      type: "ROUTE",
      clientOrNode: "BROKER",
      topic: msg.topic,
      details: `Broker routed message to ${matchingSubs.length} active subscriber${matchingSubs.length === 1 ? "" : "s"}.`,
    });

    // 4. Update subscriber counters and log delivery
    if (matchingSubs.length > 0) {
      setSubscribers((prev) =>
        prev.map((sub) => {
          if (matchingSubIds.includes(sub.id)) {
            return {
              ...sub,
              receivedCount: sub.receivedCount + 1,
              lastReceivedAt: timeStr,
            };
          }
          return sub;
        }),
      );

      for (const sub of matchingSubs) {
        newLogs.push({
          id: `log-${Date.now()}-sub-${sub.id}`,
          timestamp: timeStr,
          type: "SUB_RECV",
          clientOrNode: sub.name,
          topic: msg.topic,
          payload: msg.payload,
          qos: Math.min(msg.qos, sub.qos) as MqttQoS,
          retained: msg.retained,
          details: `Received message matching filter '${sub.filter}' (Granted QoS: ${Math.min(msg.qos, sub.qos)}).`,
        });
      }
    }

    setLogs((prev) => [...newLogs, ...prev].slice(0, 100));

    // Trigger Handshake animation
    if (!prefersReduced) {
      setActiveHandshakeStep(1);
      const totalSteps = handshakePackets.length;
      let currentStep = 1;
      const interval = setInterval(() => {
        currentStep++;
        if (currentStep <= totalSteps) {
          setActiveHandshakeStep(currentStep);
        } else {
          clearInterval(interval);
          setActiveHandshakeStep(null);
          setIsPublishing(false);
        }
      }, 400);
    } else {
      setIsPublishing(false);
    }
  }, [publishTopic, publishPayload, publishQoS, publishRetain, subscribers, handshakePackets.length, prefersReduced]);

  // Add a new subscriber
  const handleAddSubscriber = (e: React.FormEvent) => {
    e.preventDefault();
    const val = validateTopicFilter(newSubFilter);
    if (!val.valid) {
      setFilterValidationError(val.error ?? "Invalid filter.");
      return;
    }
    setFilterValidationError(null);

    const newSub: MqttSubscriber = {
      id: `sub-${Date.now()}`,
      name: newSubName.trim() || `Subscriber ${subscribers.length + 1}`,
      filter: newSubFilter.trim(),
      qos: newSubQoS,
      active: true,
      receivedCount: 0,
    };

    setSubscribers((prev) => [...prev, newSub]);

    const timeStr = new Date().toLocaleTimeString();
    const subLogs: LogEntry[] = [
      {
        id: `log-${Date.now()}-newsub`,
        timestamp: timeStr,
        type: "INFO",
        clientOrNode: "BROKER",
        details: `Client '${newSub.name}' registered subscription to filter '${newSub.filter}' with QoS ${newSub.qos}.`,
      },
    ];

    // Check if any retained messages match this newly registered subscriber
    for (const [retainedTopic, retainedMsg] of Object.entries(retainedStore)) {
      if (matchMqttTopic(newSub.filter, retainedTopic)) {
        subLogs.push({
          id: `log-${Date.now()}-ret-del-${retainedTopic}`,
          timestamp: timeStr,
          type: "RETAIN_DELIVER",
          clientOrNode: newSub.name,
          topic: retainedTopic,
          payload: retainedMsg.payload,
          qos: Math.min(newSub.qos, retainedMsg.qos) as MqttQoS,
          retained: true,
          details: `Immediate delivery of retained payload on topic '${retainedTopic}' to new subscriber '${newSub.name}'.`,
        });
        newSub.receivedCount += 1;
        newSub.lastReceivedAt = timeStr;
      }
    }

    setLogs((prev) => [...subLogs, ...prev].slice(0, 100));
    setNewSubName("");
  };

  // Toggle subscriber active state
  const handleToggleSubscriber = (id: string) => {
    setSubscribers((prev) =>
      prev.map((sub) => (sub.id === id ? { ...sub, active: !sub.active } : sub)),
    );
  };

  // Delete subscriber
  const handleDeleteSubscriber = (id: string) => {
    setSubscribers((prev) => prev.filter((sub) => sub.id !== id));
  };

  // Toggle tree collapse
  const toggleNodeCollapse = (path: string) => {
    setCollapsedNodes((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  // Recursive tree renderer
  const renderTreeNodes = (node: MqttTreeNode, level: number = 0) => {
    const isCollapsed = collapsedNodes[node.fullPath];
    const hasChildren = Object.keys(node.children).length > 0;
    const isMatchesSearch =
      treeSearch.trim() === "" ||
      node.fullPath.toLowerCase().includes(treeSearch.toLowerCase());

    if (node.name === "root") {
      return (
        <div className="space-y-1 font-mono text-xs">
          {Object.values(node.children).map((child) => renderTreeNodes(child, level))}
        </div>
      );
    }

    if (!isMatchesSearch && hasChildren) {
      // Check if any children match
      const anyChildMatches = Object.values(node.children).some((c) =>
        c.fullPath.toLowerCase().includes(treeSearch.toLowerCase()),
      );
      if (!anyChildMatches) return null;
    } else if (!isMatchesSearch) {
      return null;
    }

    return (
      <div key={node.fullPath} className="relative select-none" style={{ marginLeft: `${level * 14}px` }}>
        <div
          className={`flex items-center justify-between py-1 px-2 rounded-[var(--radius-control)] border transition-colors ${
            publishTopic === node.fullPath
              ? "bg-[var(--accent-dim)] border-accent text-ink"
              : "border-transparent hover:border-border hover:bg-[var(--surface)] text-muted"
          }`}
        >
          <div className="flex items-center gap-1.5 overflow-hidden text-ellipsis">
            {hasChildren ? (
              <button
                type="button"
                onClick={() => toggleNodeCollapse(node.fullPath)}
                aria-label={isCollapsed ? `Expand ${node.name}` : `Collapse ${node.name}`}
                className="w-4 h-4 flex items-center justify-center text-muted hover:text-accent focus-visible:outline-accent"
              >
                <svg
                  className={`w-3 h-3 transition-transform ${isCollapsed ? "" : "rotate-90"}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            ) : (
              <span className="w-4 h-4 flex items-center justify-center text-accent">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </span>
            )}

            <button
              type="button"
              onClick={() => {
                setPublishTopic(node.fullPath);
                if (node.topicDef?.example) {
                  setPublishPayload(node.topicDef.example);
                }
              }}
              className="text-left font-mono hover:text-accent focus-visible:outline-accent truncate"
              title={`Click to set publication topic to '${node.fullPath}'`}
            >
              <span className={node.isLeaf ? "text-ink font-semibold" : "text-muted"}>
                {node.name}
              </span>
              {!node.isLeaf && <span className="text-muted">/</span>}
            </button>
          </div>

          <div className="flex items-center gap-1.5 shrink-0 ml-2">
            {node.retainedPayload && (
              <span
                className="px-1.5 py-0.5 text-[10px] bg-amber-950/80 text-amber-200 border border-amber-700/80 rounded font-mono font-medium"
                title={`Retained: "${node.retainedPayload.payload}" (QoS ${node.retainedPayload.qos})`}
              >
                RET
              </span>
            )}

            {node.matchingSubscribersCount > 0 && (
              <span
                className="px-1.5 py-0.5 text-[10px] bg-[var(--accent-dim)] text-ink border border-accent/50 rounded font-mono font-medium"
                title={`${node.matchingSubscribersCount} active subscribers matching this topic`}
              >
                {node.matchingSubscribersCount} sub{node.matchingSubscribersCount === 1 ? "" : "s"}
              </span>
            )}
          </div>
        </div>

        {hasChildren && !isCollapsed && (
          <div className="border-l border-border/60 ml-2 pl-1 mt-0.5 space-y-0.5">
            {Object.values(node.children).map((child) => renderTreeNodes(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  // Filtered Terminal Logs
  const filteredLogs = useMemo(() => {
    if (terminalFilter === "all") return logs;
    if (terminalFilter === "pub") return logs.filter((l) => l.type === "PUB");
    if (terminalFilter === "broker") return logs.filter((l) => l.type === "ROUTE" || l.type === "RETAIN_STORE" || l.type === "INFO");
    return logs.filter((l) => l.clientOrNode === terminalFilter || l.type === "SUB_RECV");
  }, [logs, terminalFilter]);

  return (
    <div
      role="region"
      aria-label="MQTT Pub/Sub Broker Hierarchy Simulator"
      className="w-full min-w-0 overflow-hidden bg-surface border border-border rounded-[var(--radius-panel)] p-4 sm:p-6 space-y-6 text-ink"
    >
      {/* Top Banner / Preset & Network Selector */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="inline-block w-2 h-2 rounded-full bg-[var(--status-safe)] animate-pulse" />
            <span className="font-mono text-xs uppercase tracking-wider text-accent">
              MQTT v3.1.1 Local Broker Core
            </span>
            <span className="text-muted text-xs">&bull; Virtual Port 1883</span>
          </div>
          <p className="text-muted text-xs sm:text-sm max-w-xl">
            {currentPreset.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="mqtt-preset-select" className="sr-only">
            Select IoT Network Preset
          </label>
          <select
            id="mqtt-preset-select"
            value={selectedPresetId}
            onChange={(e) => handlePresetChange(e.target.value)}
            className="bg-bg border border-border text-ink text-xs font-mono rounded-[var(--radius-control)] px-3 py-1.5 focus-visible:outline-accent max-w-full truncate"
          >
            {presets.map((preset) => (
              <option key={preset.id} value={preset.id}>
                {preset.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => {
              setRetainedStore({});
              setLogs((prev) => [
                {
                  id: `log-clr-${Date.now()}`,
                  timestamp: new Date().toLocaleTimeString(),
                  type: "INFO",
                  clientOrNode: "BROKER",
                  details: "Retained message store cleared by operator.",
                },
                ...prev,
              ]);
            }}
            className="px-2.5 py-1.5 text-xs font-mono bg-bg border border-border text-muted hover:text-ink hover:border-accent rounded-[var(--radius-control)] focus-visible:outline-accent"
            title="Clear all retained messages currently stored on the broker"
          >
            Clear Retained ({Object.keys(retainedStore).length})
          </button>
        </div>
      </div>

      {/* Network Overview Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-xs">
        <div className="bg-bg border border-border p-2.5 rounded-[var(--radius-control)]">
          <div className="text-muted text-[11px] uppercase">Registered Topics</div>
          <div className="text-ink text-base font-semibold mt-0.5">{currentPreset.topics.length}</div>
        </div>
        <div className="bg-bg border border-border p-2.5 rounded-[var(--radius-control)]">
          <div className="text-muted text-[11px] uppercase">Active Subscribers</div>
          <div className="text-ink text-base font-semibold mt-0.5 text-accent">
            {subscribers.filter((s) => s.active).length} / {subscribers.length}
          </div>
        </div>
        <div className="bg-bg border border-border p-2.5 rounded-[var(--radius-control)]">
          <div className="text-muted text-[11px] uppercase">Retained Topics</div>
          <div className="text-ink text-base font-semibold mt-0.5 text-[var(--status-warning)]">
            {Object.keys(retainedStore).length}
          </div>
        </div>
        <div className="bg-bg border border-border p-2.5 rounded-[var(--radius-control)]">
          <div className="text-muted text-[11px] uppercase">Messages Routed</div>
          <div className="text-ink text-base font-semibold mt-0.5">{routedCount}</div>
        </div>
      </div>

      {/* Main 3-Column Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Column 1: Virtual Publisher Panel (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-bg border border-border rounded-[var(--radius-panel)] p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="font-mono text-xs uppercase tracking-wider text-accent font-semibold flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
                Virtual Publisher Node
              </h3>
              <span className="text-[10px] font-mono text-muted">ID: client-edge-01</span>
            </div>

            {/* Topic Input */}
            <div className="space-y-1">
              <label htmlFor="pub-topic-input" className="block text-xs font-mono text-muted">
                Target Topic <span className="text-accent">*</span>
              </label>
              <input
                id="pub-topic-input"
                type="text"
                value={publishTopic}
                onChange={(e) => setPublishTopic(e.target.value)}
                placeholder="e.g. amrita/coimbatore/hall-1/temperature"
                className="w-full bg-surface border border-border text-ink font-mono text-xs px-2.5 py-1.5 rounded-[var(--radius-control)] focus-visible:outline-accent"
              />
              <p className="text-[10px] text-muted">
                Must be an exact topic string. Wildcards (<code className="text-accent">+</code>, <code className="text-accent">#</code>) are strictly forbidden in publication topics.
              </p>
            </div>

            {/* Quick Topic Chips */}
            <div className="space-y-1">
              <span className="text-[10px] font-mono text-muted uppercase">Sample Topics:</span>
              <div className="flex flex-wrap gap-1">
                {currentPreset.topics.slice(0, 4).map((top) => (
                  <button
                    key={top.path}
                    type="button"
                    onClick={() => {
                      setPublishTopic(top.path);
                      setPublishPayload(top.example);
                    }}
                    className={`px-1.5 py-0.5 text-[10px] font-mono rounded border ${
                      publishTopic === top.path
                        ? "bg-[var(--accent-dim)] text-ink font-medium border-accent"
                        : "bg-surface text-muted border-border hover:border-accent"
                    }`}
                  >
                    {top.path.split("/").slice(-2).join("/")}
                  </button>
                ))}
              </div>
            </div>

            {/* Payload Input */}
            <div className="space-y-1">
              <label htmlFor="pub-payload-input" className="block text-xs font-mono text-muted">
                Telemetry Payload
              </label>
              <textarea
                id="pub-payload-input"
                rows={3}
                value={publishPayload}
                onChange={(e) => setPublishPayload(e.target.value)}
                placeholder='e.g. 26.4 or {"temp": 26.4, "alert": false}'
                className="w-full bg-surface border border-border text-ink font-mono text-xs p-2 rounded-[var(--radius-control)] focus-visible:outline-accent resize-none"
              />
            </div>

            {/* QoS and Retain Controls */}
            <div className="grid grid-cols-2 gap-3 pt-1">
              {/* QoS Selector */}
              <div className="space-y-1">
                <span className="block text-xs font-mono text-muted">Quality of Service</span>
                <div className="grid grid-cols-3 gap-1">
                  {([0, 1, 2] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setPublishQoS(q)}
                      className={`py-1 text-xs font-mono rounded-[var(--radius-control)] border text-center ${
                        publishQoS === q
                          ? "bg-[var(--accent-dim)] border-accent text-ink font-semibold"
                          : "bg-surface border-border text-muted hover:text-ink"
                      }`}
                    >
                      QoS {q}
                    </button>
                  ))}
                </div>
              </div>

              {/* Retain Toggle */}
              <div className="space-y-1">
                <span className="block text-xs font-mono text-muted">Retain Flag</span>
                <label className="flex items-center gap-2 mt-1 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={publishRetain}
                    onChange={(e) => setPublishRetain(e.target.checked)}
                    className="accent-[var(--accent)] w-4 h-4 rounded"
                  />
                  <span className="text-xs font-mono text-ink">
                    {publishRetain ? "Retained ON" : "No Retain"}
                  </span>
                </label>
              </div>
            </div>

            {/* Publish Button */}
            <button
              type="button"
              onClick={handlePublish}
              disabled={isPublishing}
              className={`w-full py-2 px-3 font-mono text-xs font-semibold uppercase tracking-wider rounded-[var(--radius-control)] border transition-all ${
                isPublishing
                  ? "bg-accent/50 text-ink/70 border-accent/50 cursor-wait"
                  : "bg-accent text-bg border-accent hover:brightness-110 active:translate-y-0.5 focus-visible:outline-accent"
              }`}
            >
              {isPublishing ? "Dispatching Handshake..." : "Publish to Broker"}
            </button>
          </div>

          {/* Preset Sample Subscriptions Card */}
          <div className="bg-bg border border-border rounded-[var(--radius-panel)] p-4 space-y-3">
            <h4 className="font-mono text-xs uppercase tracking-wider text-accent font-semibold">
              Sample Wildcard Recipes
            </h4>
            <div className="space-y-2">
              {currentPreset.sampleSubscriptions.map((sub, i) => (
                <div
                  key={i}
                  className="bg-surface border border-border/80 p-2 rounded-[var(--radius-control)] hover:border-accent transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <code className="font-mono text-xs text-accent font-semibold">{sub.filter}</code>
                    <button
                      type="button"
                      onClick={() => {
                        setNewSubFilter(sub.filter);
                        setNewSubName(`Watcher (${sub.filter.split("/").pop()})`);
                      }}
                      className="text-[10px] font-mono text-muted hover:text-accent underline"
                    >
                      Use Filter
                    </button>
                  </div>
                  <p className="text-[11px] text-muted leading-tight">{sub.description}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Column 2: Topic Hierarchy Tree Explorer (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-bg border border-border rounded-[var(--radius-panel)] p-4 space-y-3 flex flex-col h-[520px]">
            <div className="flex items-center justify-between border-b border-border pb-2 shrink-0">
              <h3 className="font-mono text-xs uppercase tracking-wider text-accent font-semibold flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                </svg>
                Topic Hierarchy Tree
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCollapsedNodes({})}
                  className="text-[10px] font-mono text-muted hover:text-accent"
                >
                  Expand All
                </button>
              </div>
            </div>

            {/* Tree Search Box */}
            <div className="shrink-0">
              <input
                type="text"
                value={treeSearch}
                onChange={(e) => setTreeSearch(e.target.value)}
                placeholder="Filter tree branches..."
                className="w-full bg-surface border border-border text-ink font-mono text-xs px-2.5 py-1 rounded-[var(--radius-control)] focus-visible:outline-accent"
              />
            </div>

            {/* Scrollable Tree Container */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-1">
              {renderTreeNodes(topicTree)}
            </div>

            <div className="shrink-0 border-t border-border pt-2 text-[10px] font-mono text-muted flex items-center justify-between">
              <span>Click node to set publisher topic</span>
              <span className="text-accent">[N subs] = matching filters</span>
            </div>
          </div>
        </div>

        {/* Column 3: Virtual Subscribers & Wildcard Engine (4 cols) */}
        <div className="lg:col-span-4 space-y-4">
          {/* Add Subscriber Form */}
          <form
            onSubmit={handleAddSubscriber}
            className="bg-bg border border-border rounded-[var(--radius-panel)] p-4 space-y-3"
          >
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h3 className="font-mono text-xs uppercase tracking-wider text-accent font-semibold flex items-center gap-1.5">
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
                Add Subscription
              </h3>
              <span className="text-[10px] font-mono text-muted">MQTT Filter Tester</span>
            </div>

            <div className="space-y-1">
              <label htmlFor="new-sub-filter" className="block text-xs font-mono text-muted">
                Subscription Filter <span className="text-accent">*</span>
              </label>
              <div className="flex gap-1.5">
                <input
                  id="new-sub-filter"
                  type="text"
                  value={newSubFilter}
                  onChange={(e) => setNewSubFilter(e.target.value)}
                  placeholder="e.g. amrita/coimbatore/+/temperature"
                  className="flex-1 bg-surface border border-border text-ink font-mono text-xs px-2.5 py-1.5 rounded-[var(--radius-control)] focus-visible:outline-accent"
                />
                <button
                  type="button"
                  onClick={() => setNewSubFilter((prev) => (prev.endsWith("/") ? `${prev}+` : `${prev}/+`))}
                  className="px-2 py-1 bg-surface border border-border text-accent font-mono text-xs hover:border-accent rounded-[var(--radius-control)]"
                  title="Append single-level wildcard (+)"
                >
                  +
                </button>
                <button
                  type="button"
                  onClick={() => setNewSubFilter((prev) => (prev.endsWith("/") ? `${prev}#` : `${prev}/#`))}
                  className="px-2 py-1 bg-surface border border-border text-accent font-mono text-xs hover:border-accent rounded-[var(--radius-control)]"
                  title="Append multi-level wildcard (#)"
                >
                  #
                </button>
              </div>

              {/* Live Match Engine Indicator */}
              {filterValidationError ? (
                <p className="text-[10px] font-mono text-[var(--status-danger)] mt-1">
                  &bull; {filterValidationError}
                </p>
              ) : filterValidation.error ? (
                <p className="text-[10px] font-mono text-[var(--status-danger)] mt-1">
                  &bull; {filterValidation.error}
                </p>
              ) : (
                <p className="text-[10px] font-mono text-[var(--status-safe)] mt-1">
                  &bull; Valid wildcard filter &mdash; Matches {filterValidation.matchingTopics.length} known topic{filterValidation.matchingTopics.length === 1 ? "" : "s"}.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <label htmlFor="new-sub-name" className="block text-[11px] font-mono text-muted">
                  Client Label
                </label>
                <input
                  id="new-sub-name"
                  type="text"
                  value={newSubName}
                  onChange={(e) => setNewSubName(e.target.value)}
                  placeholder="Telemetry Logger"
                  className="w-full bg-surface border border-border text-ink font-mono text-xs px-2 py-1 rounded-[var(--radius-control)] focus-visible:outline-accent"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="new-sub-qos" className="block text-[11px] font-mono text-muted">
                  Max QoS
                </label>
                <select
                  id="new-sub-qos"
                  value={newSubQoS}
                  onChange={(e) => setNewSubQoS(Number(e.target.value) as MqttQoS)}
                  className="w-full bg-surface border border-border text-ink font-mono text-xs px-2 py-1 rounded-[var(--radius-control)] focus-visible:outline-accent"
                >
                  <option value={0}>QoS 0 (At most once)</option>
                  <option value={1}>QoS 1 (At least once)</option>
                  <option value={2}>QoS 2 (Exactly once)</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-1.5 font-mono text-xs font-semibold bg-surface border border-accent text-accent hover:bg-[var(--accent-dim)] rounded-[var(--radius-control)] transition-colors"
            >
              Register Subscriber Node
            </button>
          </form>

          {/* Active Subscribers List */}
          <div className="bg-bg border border-border rounded-[var(--radius-panel)] p-4 space-y-3 max-h-[280px] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-2">
              <h4 className="font-mono text-xs uppercase tracking-wider text-muted font-semibold">
                Active Client Nodes ({subscribers.length})
              </h4>
            </div>

            <div className="space-y-2">
              {subscribers.map((sub) => {
                const wasDelivered = lastDeliveredSubIds.includes(sub.id);
                return (
                  <div
                    key={sub.id}
                    className={`p-2.5 rounded-[var(--radius-control)] border transition-all ${
                      wasDelivered
                        ? "bg-[var(--accent-dim)] border-accent shadow-[0_0_12px_rgba(74,158,191,0.25)]"
                        : sub.active
                        ? "bg-surface border-border"
                        : "bg-surface/40 border-border/40 opacity-60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 truncate">
                        <button
                          type="button"
                          onClick={() => handleToggleSubscriber(sub.id)}
                          className={`w-2 h-2 rounded-full ${
                            sub.active ? "bg-[var(--status-safe)]" : "bg-muted"
                          }`}
                          title={sub.active ? "Click to deactivate" : "Click to activate"}
                        />
                        <span className="font-mono text-xs font-semibold text-ink truncate">
                          {sub.name}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-mono text-[10px] px-1 py-0.5 rounded bg-bg text-muted border border-border">
                          QoS {sub.qos}
                        </span>
                        <span className="font-mono text-[10px] text-accent font-semibold">
                          {sub.receivedCount} msgs
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteSubscriber(sub.id)}
                          className="text-muted hover:text-[var(--status-danger)] p-0.5"
                          title="Remove subscriber"
                          aria-label={`Delete subscriber ${sub.name}`}
                        >
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    <div className="mt-1 flex items-center justify-between text-[11px] font-mono text-muted">
                      <span className={`truncate ${wasDelivered ? "text-ink font-medium" : "text-accent"}`} title={sub.filter}>
                        {sub.filter}
                      </span>
                      {sub.lastReceivedAt && (
                        <span className="text-[10px] text-muted shrink-0 ml-2">
                          {sub.lastReceivedAt}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* QoS Protocol Handshake Visualizer (Vector SVG) */}
      <section
        aria-label="QoS Protocol Handshake Visualizer"
        className="bg-bg border border-border rounded-[var(--radius-panel)] p-4 sm:p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs uppercase tracking-wider text-accent font-semibold">
                QoS Protocol Handshake Visualizer
              </span>
              <span className="font-mono text-xs text-muted">&bull; Sequence Trace</span>
            </div>
            <p className="text-xs text-muted max-w-xl mt-0.5">
              Interactive packet sequence diagram modeling RFC 3117 / MQTT v3.1.1 packet exchanges for QoS 0, QoS 1, and QoS 2 handshakes.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-muted">Diagram Mode:</span>
            <div className="flex rounded-[var(--radius-control)] border border-border overflow-hidden">
              {([0, 1, 2] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setHandshakeFilterQoS(q)}
                  className={`px-3 py-1 font-mono text-xs ${
                    handshakeFilterQoS === q
                      ? "bg-accent text-bg font-semibold"
                      : "bg-surface text-muted hover:text-ink"
                  }`}
                >
                  QoS {q}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Vector SVG Diagram & Details Drawer */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start min-w-0">
          {/* SVG Diagram Canvas (8 cols) */}
          <div
            tabIndex={0}
            role="region"
            aria-label="QoS packet sequence diagram canvas"
            className="lg:col-span-8 min-w-0 w-full bg-surface border border-border rounded-[var(--radius-control)] p-4 overflow-x-auto focus-visible:outline-accent"
          >
            <svg
              viewBox={`0 0 680 ${handshakeFilterQoS === 2 ? 370 : handshakeFilterQoS === 1 ? 250 : 160}`}
              className="w-full min-w-[500px] h-auto font-mono text-xs select-none"
              role="img"
              aria-label={`MQTT QoS ${handshakeFilterQoS} Sequence Diagram`}
            >
              {/* Lifeline Headers */}
              <rect x="30" y="8" width="130" height="28" rx="2" fill="var(--bg)" stroke="var(--border)" strokeWidth="1" />
              <text x="95" y="26" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="bold">
                Publisher Node
              </text>

              <rect x="275" y="8" width="130" height="28" rx="2" fill="var(--bg)" stroke="var(--border)" strokeWidth="1" />
              <text x="340" y="26" textAnchor="middle" fill="var(--accent)" fontSize="11" fontWeight="bold">
                MQTT Broker
              </text>

              <rect x="520" y="8" width="130" height="28" rx="2" fill="var(--bg)" stroke="var(--border)" strokeWidth="1" />
              <text x="585" y="26" textAnchor="middle" fill="var(--ink)" fontSize="11" fontWeight="bold">
                Subscriber(s)
              </text>

              {/* Vertical Lifelines */}
              <line x1="95" y1="36" x2="95" y2={handshakeFilterQoS === 2 ? 360 : handshakeFilterQoS === 1 ? 240 : 150} stroke="var(--border)" strokeWidth="1.5" strokeDasharray="4 4" />
              <line x1="340" y1="36" x2="340" y2={handshakeFilterQoS === 2 ? 360 : handshakeFilterQoS === 1 ? 240 : 150} stroke="var(--border)" strokeWidth="1.5" strokeDasharray="4 4" />
              <line x1="585" y1="36" x2="585" y2={handshakeFilterQoS === 2 ? 360 : handshakeFilterQoS === 1 ? 240 : 150} stroke="var(--border)" strokeWidth="1.5" strokeDasharray="4 4" />

              {/* Packet Arrows */}
              {handshakePackets.map((pkt) => {
                const isActive = activeHandshakeStep === pkt.id;
                const isSelected = selectedPacketInfo?.id === pkt.id;

                let xStart = 95;
                let xEnd = 340;
                let textX = 217;

                if (pkt.direction === "pub-to-broker") {
                  xStart = 95;
                  xEnd = 340;
                  textX = 217;
                } else if (pkt.direction === "broker-to-pub") {
                  xStart = 340;
                  xEnd = 95;
                  textX = 217;
                } else if (pkt.direction === "broker-to-sub") {
                  xStart = 340;
                  xEnd = 585;
                  textX = 462;
                } else if (pkt.direction === "sub-to-broker") {
                  xStart = 585;
                  xEnd = 340;
                  textX = 462;
                }

                const strokeColor = isActive || isSelected ? "var(--accent)" : "var(--muted)";
                const fillColor = isActive || isSelected ? "var(--accent)" : "var(--ink)";

                return (
                  <g
                    key={pkt.id}
                    className="cursor-pointer group"
                    onClick={() => setSelectedPacketInfo(pkt)}
                  >
                    {/* Hover hotspot */}
                    <rect
                      x={Math.min(xStart, xEnd) - 5}
                      y={pkt.yOffset - 14}
                      width={Math.abs(xEnd - xStart) + 10}
                      height="26"
                      fill="transparent"
                      className="group-hover:fill-[var(--accent-dim)]/40 transition-colors"
                    />

                    {/* Vector line */}
                    <line
                      x1={xStart}
                      y1={pkt.yOffset}
                      x2={xEnd}
                      y2={pkt.yOffset}
                      stroke={strokeColor}
                      strokeWidth={isActive ? "2.5" : "1.5"}
                    />

                    {/* Arrow head */}
                    <polygon
                      points={
                        xEnd > xStart
                          ? `${xEnd},${pkt.yOffset} ${xEnd - 8},${pkt.yOffset - 4} ${xEnd - 8},${pkt.yOffset + 4}`
                          : `${xEnd},${pkt.yOffset} ${xEnd + 8},${pkt.yOffset - 4} ${xEnd + 8},${pkt.yOffset + 4}`
                      }
                      fill={strokeColor}
                    />

                    {/* Packet Label */}
                    <text
                      x={textX}
                      y={pkt.yOffset - 5}
                      textAnchor="middle"
                      fill={fillColor}
                      fontSize="10"
                      fontWeight={isActive || isSelected ? "bold" : "normal"}
                    >
                      {pkt.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Packet Details Inspector Drawer (4 cols) */}
          <div className="lg:col-span-4 bg-bg border border-border rounded-[var(--radius-control)] p-4 space-y-3">
            <h4 className="font-mono text-xs uppercase tracking-wider text-accent font-semibold">
              Packet Header Inspector
            </h4>

            {selectedPacketInfo ? (
              <div className="space-y-2.5 font-mono text-xs">
                <div>
                  <span className="text-muted text-[11px] block">Packet Type:</span>
                  <span className="text-ink font-semibold">{selectedPacketInfo.packetType}</span>
                </div>
                <div>
                  <span className="text-muted text-[11px] block">Control Flags:</span>
                  <span className="text-accent">{selectedPacketInfo.flags}</span>
                </div>
                <div>
                  <span className="text-muted text-[11px] block">Transit Path:</span>
                  <span className="text-ink">
                    {selectedPacketInfo.from.toUpperCase()} &rarr; {selectedPacketInfo.to.toUpperCase()}
                  </span>
                </div>
                <div>
                  <span className="text-muted text-[11px] block">Protocol Semantics:</span>
                  <p className="text-muted text-[11px] leading-relaxed">
                    {selectedPacketInfo.description}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-muted text-xs font-mono space-y-2">
                <p>Click on any vector packet arrow in the sequence diagram to inspect its binary MQTT frame parameters.</p>
                <div className="p-2 bg-surface rounded text-[11px] border border-border">
                  <span className="text-accent font-semibold block mb-0.5">
                    {handshakeFilterQoS === 0 && "QoS 0: At most once delivery"}
                    {handshakeFilterQoS === 1 && "QoS 1: At least once delivery"}
                    {handshakeFilterQoS === 2 && "QoS 2: Exactly once delivery"}
                  </span>
                  <span>
                    {handshakeFilterQoS === 0 && "Zero acknowledgment packets. Packet loss is acceptable for continuous streaming."}
                    {handshakeFilterQoS === 1 && "Guaranteed arrival with PUBACK. Potential duplicate delivery upon network timeout."}
                    {handshakeFilterQoS === 2 && "Dual two-step handshake (PUBLISH/PUBREC & PUBREL/PUBCOMP) eliminating duplicates."}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Real-time Message Bus & Delivery Terminal */}
      <section
        aria-label="Real-time Message Bus and Delivery Terminal"
        className="bg-bg border border-border rounded-[var(--radius-panel)] p-4 space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs uppercase tracking-wider text-accent font-semibold">
              Live Message Bus Terminal
            </span>
            <span className="font-mono text-xs text-muted">&bull; Event Stream</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="log-filter-select" className="sr-only">
              Filter Log Stream
            </label>
            <select
              id="log-filter-select"
              value={terminalFilter}
              onChange={(e) => setTerminalFilter(e.target.value)}
              className="bg-surface border border-border text-ink text-xs font-mono rounded px-2.5 py-1 focus-visible:outline-accent"
            >
              <option value="all">All Events ({logs.length})</option>
              <option value="pub">Publications Only</option>
              <option value="broker">Broker Routing Only</option>
              {subscribers.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name} Only
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setLogs([])}
              className="px-2.5 py-1 text-xs font-mono bg-surface border border-border text-muted hover:text-ink rounded focus-visible:outline-accent"
            >
              Clear Log
            </button>
          </div>
        </div>

        {/* Monospaced Log Stream */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Terminal log output"
          className="h-60 overflow-y-auto bg-surface border border-border/80 rounded-[var(--radius-control)] p-3 font-mono text-xs space-y-1.5 focus-visible:outline-accent"
        >
          {filteredLogs.length === 0 ? (
            <div className="text-muted italic py-4 text-center">
              No message events recorded yet. Publish a message to initiate the delivery bus.
            </div>
          ) : (
            filteredLogs.map((log) => {
              let badgeColor = "text-ink bg-[var(--accent-dim)] border-accent/60";
              if (log.type === "PUB") badgeColor = "text-sky-200 bg-sky-950/80 border-sky-600/80";
              if (log.type === "SUB_RECV") badgeColor = "text-emerald-200 bg-emerald-950/80 border-emerald-600/80";
              if (log.type === "RETAIN_STORE" || log.type === "RETAIN_DELIVER")
                badgeColor = "text-amber-200 bg-amber-950/80 border-amber-600/80";

              return (
                <div key={log.id} className="flex items-start gap-2 hover:bg-bg/40 px-1 py-0.5 rounded">
                  <span className="text-muted shrink-0 text-[11px]">{log.timestamp}</span>
                  <span className={`px-1.5 py-0.2 rounded text-[10px] font-semibold border shrink-0 ${badgeColor}`}>
                    {log.type}
                  </span>
                  <span className="text-ink shrink-0 font-semibold">[{log.clientOrNode}]</span>
                  <span className="text-ink break-all">{log.details}</span>
                  {log.payload && (
                    <span className="text-muted text-[11px] shrink-0 ml-auto">
                      payload: &quot;{log.payload}&quot;
                    </span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
