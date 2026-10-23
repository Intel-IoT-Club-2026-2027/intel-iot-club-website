"use client";

import { Component, createRef, type ErrorInfo, type ReactNode } from "react";
import { recordCrash, type CrashTelemetryEntry } from "@/src/lib/crashTelemetry";
import "./diagnostics.css";

interface Props { fallbackTitle?: string; workbenchName?: string; children: ReactNode }
interface State { error: Error | null; entry: CrashTelemetryEntry | null; generation: number; copyStatus: string }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, entry: null, generation: 0, copyStatus: "" };
  private panel = createRef<HTMLDivElement>();

  static getDerivedStateFromError(thrown: unknown) {
    const error = thrown instanceof Error ? thrown : new Error(typeof thrown === "string" ? thrown : "Unknown runtime error");
    return { error };
  }

  componentDidCatch(_error: Error, info: ErrorInfo) {
    const entry = recordCrash(this.state.error ?? new Error("Unknown runtime error"), this.props.workbenchName ?? "Workbench", info.componentStack ?? "");
    this.setState({ entry });
    this.panel.current?.focus();
  }

  private reset = () => {
    this.setState(state => ({ error: null, entry: null, copyStatus: "", generation: state.generation + 1 }), () => {
      const target = this.panel.current?.querySelector<HTMLElement>("button, input, select, textarea, [tabindex='0']");
      (target ?? this.panel.current)?.focus();
    });
  };

  private copy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(this.state.entry ?? { errorMessage: this.state.error?.message }, null, 2));
      this.setState({ copyStatus: "Diagnostics copied." });
    } catch {
      this.setState({ copyStatus: "Clipboard unavailable. Select the diagnostic details below to copy them." });
    }
  };

  render() {
    const { error, entry, generation, copyStatus } = this.state;
    return <div ref={this.panel} tabIndex={-1} className={error ? "diagnostics diagnostics-fallback" : undefined}>
      {error ? <>
        <h2>{this.props.fallbackTitle ?? "Tool temporarily unavailable"}</h2>
        <p role="alert">{this.props.workbenchName ?? "Workbench"} encountered an unexpected runtime state.</p>
        <p>Reset this tool to try again. Unsaved inputs in this tool will be cleared.</p>
        <div className="diagnostics-actions">
          <button type="button" onClick={this.reset}>Reset component state</button>
          <button type="button" onClick={this.copy}>Copy error diagnostics</button>
        </div>
        <p role="status">{copyStatus}</p>
        <details><summary>Error details and stack trace</summary>
          <pre className="font-mono">{entry ? JSON.stringify(entry, null, 2) : error.stack ?? error.message}</pre>
        </details>
      </> : <div key={generation}>{this.props.children}</div>}
    </div>;
  }
}
