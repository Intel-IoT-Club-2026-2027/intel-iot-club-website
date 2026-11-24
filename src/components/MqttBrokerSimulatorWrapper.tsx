"use client";

import dynamic from "next/dynamic";

const MqttBrokerSimulatorInner = dynamic(
  () => import("./MqttBrokerSimulator").then((mod) => mod.MqttBrokerSimulator),
  {
    ssr: false,
    loading: () => (
      <div className="w-full p-8 rounded-[var(--radius-panel)] bg-surface border border-border flex items-center justify-center min-h-[360px]">
        <div className="flex flex-col items-center gap-2">
          <span className="font-mono text-xs text-accent">04 protocol simulation</span>
          <span className="font-mono text-xs text-muted">
            Loading MQTT broker simulator...
          </span>
        </div>
      </div>
    ),
  }
);

export function MqttBrokerSimulator() {
  return <MqttBrokerSimulatorInner />;
}
