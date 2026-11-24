export interface CrashTelemetryEntry {
  id: string;
  timestamp: string;
  workbench: string;
  errorMessage: string;
  stackTrace: string;
  userAgent: string;
  viewport: { width: number; height: number };
  route: string;
}

export const CRASH_LOG_KEY = "intel_iot_crash_logs";
export const CRASH_LOG_EVENT = "intel-iot:crash-log";
export const OPEN_DIAGNOSTICS_EVENT = "intel-iot:open-diagnostics";
let memoryOnly = false;
let memoryLogs: CrashTelemetryEntry[] = [];

function isEntry(value: unknown): value is CrashTelemetryEntry {
  if (!value || typeof value !== "object") return false;
  const entry = value as Partial<CrashTelemetryEntry>;
  return [entry.id, entry.timestamp, entry.workbench, entry.errorMessage,
    entry.stackTrace, entry.userAgent, entry.route].every(value => typeof value === "string") &&
    typeof entry.viewport?.width === "number" && typeof entry.viewport?.height === "number";
}

export function readCrashLogs(): CrashTelemetryEntry[] {
  if (typeof window === "undefined") return [];
  if (memoryOnly) return memoryLogs;
  try {
    const raw = window.sessionStorage.getItem(CRASH_LOG_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    memoryLogs = Array.isArray(parsed) ? parsed.filter(isEntry).slice(-20) : [];
  } catch {
    // Storage can be denied, full, or corrupted. Diagnostics must not crash recovery.
  }
  return memoryLogs;
}

export function recordCrash(error: Error, workbench: string, componentStack = ""): CrashTelemetryEntry {
  const entry: CrashTelemetryEntry = {
    id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`, timestamp: new Date().toISOString(), workbench,
    errorMessage: error.message.slice(0, 2000),
    stackTrace: `${error.stack ?? error.message}\n${componentStack}`.slice(0, 16000),
    userAgent: navigator.userAgent,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    route: window.location.pathname,
  };
  const logs = readCrashLogs();
  // A repeat of the same crash in the same workbench/route replaces the older entry.
  memoryLogs = [...logs.filter(log => !(log.workbench === entry.workbench &&
    log.route === entry.route && log.errorMessage === entry.errorMessage)), entry].slice(-20);
  try { window.sessionStorage.setItem(CRASH_LOG_KEY, JSON.stringify(memoryLogs)); } catch { memoryOnly = true; }
  window.dispatchEvent(new Event(CRASH_LOG_EVENT));
  return entry;
}

export function inspectClientStorage(): Record<string, string> {
  const entries: Record<string, string> = {};
  const storage = window.localStorage;
  for (let i = 0; i < storage.length; i++) {
    const key = storage.key(i);
    if (key && (key.startsWith("intel_iot_") || key.startsWith("intel-iot-club:"))) {
      entries[key] = storage.getItem(key) ?? "";
    }
  }
  return entries;
}

export function clearClientStorageItem(key: string) {
  if (!key.startsWith("intel_iot_") && !key.startsWith("intel-iot-club:")) return;
  const oldValue = window.localStorage.getItem(key);
  window.localStorage.removeItem(key);
  // Notify the existing same-tab external stores as well as the inspector.
  window.dispatchEvent(new StorageEvent("storage", { key, oldValue, newValue: null, storageArea: window.localStorage }));
}
