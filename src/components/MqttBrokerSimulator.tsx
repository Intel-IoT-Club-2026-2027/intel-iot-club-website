"use client";

import React, { lazy, Suspense, useSyncExternalStore } from "react";

export type MqttQoS = 0 | 1 | 2;

export interface MqttTopicDefinition {
  path: string;
  payloadType: "float" | "boolean" | "hex" | "json" | "string";
  example: string;
  unit?: string;
}

export interface MqttSampleSubscription {
  filter: string;
  description: string;
}

export interface MqttPreset {
  id: string;
  name: string;
  description: string;
  topics: MqttTopicDefinition[];
  sampleSubscriptions: MqttSampleSubscription[];
}

export interface MqttMessage {
  id: string;
  topic: string;
  payload: string;
  qos: MqttQoS;
  retained: boolean;
  timestamp: string;
  publisherId: string;
  packetId?: number;
}

export interface MqttSubscriber {
  id: string;
  name: string;
  filter: string;
  qos: MqttQoS;
  active: boolean;
  receivedCount: number;
  lastReceivedAt?: string;
}

export interface MqttTreeNode {
  name: string;
  fullPath: string;
  isLeaf: boolean;
  children: Record<string, MqttTreeNode>;
  topicDef?: MqttTopicDefinition;
  retainedPayload?: {
    payload: string;
    qos: MqttQoS;
    timestamp: string;
  };
  matchingSubscribersCount: number;
}

/**
 * Validates an MQTT Topic Filter according to MQTT v3.1.1 rules.
 */
export function validateTopicFilter(filter: string): { valid: boolean; error?: string } {
  if (!filter || filter.trim().length === 0) {
    return { valid: false, error: "Topic filter cannot be empty." };
  }

  const parts = filter.split("/");
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];

    // Single-level wildcard '+' must occupy an entire level
    if (part.includes("+") && part !== "+") {
      return {
        valid: false,
        error: "Single-level wildcard '+' must occupy an entire topic level (e.g. 'a/+/c', not 'a/b+c').",
      };
    }

    // Multi-level wildcard '#' must occupy an entire level and be the final token
    if (part.includes("#")) {
      if (part !== "#") {
        return {
          valid: false,
          error: "Multi-level wildcard '#' must occupy an entire topic level (e.g. 'a/#', not 'a/#b').",
        };
      }
      if (i !== parts.length - 1) {
        return {
          valid: false,
          error: "Multi-level wildcard '#' must be the last level in the topic filter.",
        };
      }
    }
  }

  return { valid: true };
}

/**
 * Matches an MQTT publication topic against a subscriber's topic filter
 * strictly following the MQTT v3.1.1 specification (Section 4.7).
 */
export function matchMqttTopic(filter: string, topic: string): boolean {
  if (!filter || !topic) return false;
  if (filter === topic) return true;

  // Publication topic cannot contain wildcard characters
  if (topic.includes("+") || topic.includes("#")) return false;

  // Single '#' filter matches any topic
  if (filter === "#") return true;

  const filterParts = filter.split("/");
  const topicParts = topic.split("/");

  for (let i = 0; i < filterParts.length; i++) {
    const f = filterParts[i];

    if (f === "#") {
      // In MQTT v3.1.1, '#' matches zero or more levels.
      // e.g., 'sport/tennis/#' matches 'sport/tennis' as well as 'sport/tennis/player1'.
      return true;
    }

    // Topic ran out of levels before the filter ended
    if (i >= topicParts.length) {
      return false;
    }

    const t = topicParts[i];

    if (f === "+") {
      // Matches exactly one topic level
      continue;
    }

    if (f !== t) {
      return false;
    }
  }

  // All parts matched and filter did not end with '#' wildcard
  return filterParts.length === topicParts.length;
}

/**
 * Builds a hierarchical tree from a collection of topic paths, retained payloads, and active subscribers.
 */
export function buildTopicTree(
  topics: MqttTopicDefinition[],
  retainedMessages: Record<string, { payload: string; qos: MqttQoS; timestamp: string }>,
  subscribers: MqttSubscriber[],
): MqttTreeNode {
  const root: MqttTreeNode = {
    name: "root",
    fullPath: "",
    isLeaf: false,
    children: {},
    matchingSubscribersCount: 0,
  };

  // Map known topics
  for (const t of topics) {
    const segments = t.path.split("/");
    let current = root;
    let accumulatedPath = "";

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      accumulatedPath = accumulatedPath ? `${accumulatedPath}/${seg}` : seg;
      const isLast = i === segments.length - 1;

      if (!current.children[seg]) {
        current.children[seg] = {
          name: seg,
          fullPath: accumulatedPath,
          isLeaf: isLast,
          children: {},
          matchingSubscribersCount: 0,
        };
      }

      current = current.children[seg];
      if (isLast) {
        current.isLeaf = true;
        current.topicDef = t;
      }
    }
  }

  // Also include topics that have retained messages even if not in original preset
  for (const [retainedPath, retainedData] of Object.entries(retainedMessages)) {
    const segments = retainedPath.split("/");
    let current = root;
    let accumulatedPath = "";

    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      accumulatedPath = accumulatedPath ? `${accumulatedPath}/${seg}` : seg;
      const isLast = i === segments.length - 1;

      if (!current.children[seg]) {
        current.children[seg] = {
          name: seg,
          fullPath: accumulatedPath,
          isLeaf: isLast,
          children: {},
          matchingSubscribersCount: 0,
        };
      }
      current = current.children[seg];
      if (isLast) {
        current.isLeaf = true;
        current.retainedPayload = retainedData;
      }
    }
  }

  // Attach retained messages to existing leaf nodes
  function attachRetained(node: MqttTreeNode) {
    if (node.isLeaf && retainedMessages[node.fullPath]) {
      node.retainedPayload = retainedMessages[node.fullPath];
    }
    for (const child of Object.values(node.children)) {
      attachRetained(child);
    }
  }
  attachRetained(root);

  // Compute matching subscribers count for each node
  const activeSubs = subscribers.filter((s) => s.active);
  function computeSubscriberMatches(node: MqttTreeNode) {
    let count = 0;
    if (node.fullPath) {
      count = activeSubs.filter((s) => matchMqttTopic(s.filter, node.fullPath)).length;
    }
    node.matchingSubscribersCount = count;
    for (const child of Object.values(node.children)) {
      computeSubscriberMatches(child);
    }
  }
  computeSubscriberMatches(root);

  return root;
}

const emptySubscribe = () => () => {};

function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

const MqttBrokerSimulatorView = lazy(() => import("./MqttBrokerSimulatorView"));

export function MqttBrokerSimulator() {
  const isMounted = useIsMounted();

  if (!isMounted) {
    return (
      <div
        role="region"
        aria-label="MQTT Pub/Sub Broker Hierarchy Simulator"
        className="w-full bg-surface border border-border rounded-[var(--radius-panel)] p-6 min-h-[500px] flex flex-col items-center justify-center font-mono text-xs text-muted"
      >
        <span className="inline-block w-3 h-3 rounded-full border-2 border-accent border-t-transparent animate-spin mb-3" />
        <span>Initializing MQTT broker hierarchy simulator &bull; Topic tree engine...</span>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div
          role="region"
          aria-label="MQTT Pub/Sub Broker Hierarchy Simulator"
          className="w-full bg-surface border border-border rounded-[var(--radius-panel)] p-6 min-h-[500px] flex flex-col items-center justify-center font-mono text-xs text-muted"
        >
          <span className="inline-block w-3 h-3 rounded-full border-2 border-accent border-t-transparent animate-spin mb-3" />
          <span>Loading MQTT broker hierarchy simulator...</span>
        </div>
      }
    >
      <MqttBrokerSimulatorView />
    </Suspense>
  );
}

export default MqttBrokerSimulator;
