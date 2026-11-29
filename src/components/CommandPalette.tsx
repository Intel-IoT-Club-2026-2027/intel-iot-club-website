"use client";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Search, ArrowRight, CornerDownLeft, Sparkles, Cpu, Radio, BookOpen, Layers, Zap } from "lucide-react";

export interface SearchItem {
  id: string;
  title: string;
  category: "Navigation" | "Projects" | "Wings" | "Lab Hardware" | "Engineering Notes" | "Tools";
  description: string;
  href?: string;
  action?: () => void;
  keywords?: string[];
  shortcut?: string;
}

const DEFAULT_COMMANDS: SearchItem[] = [
  // Navigation
  { id: "nav-home", title: "Home Overview", category: "Navigation", description: "Return to homepage overview", href: "/" },
  { id: "nav-projects", title: "Projects & Hardware Repositories", category: "Navigation", description: "Shipped and active club engineering projects", href: "/projects" },
  { id: "nav-events", title: "Technical Events & Hackathons", category: "Navigation", description: "Upcoming hackathons, workshops, and symposiums", href: "/events" },
  { id: "nav-verify", title: "Attendee Pass Verification Desk", category: "Navigation", description: "Event operations check-in portal", href: "/events/verify" },
  { id: "nav-wings", title: "Club Wings & Divisions", category: "Navigation", description: "AI & Software, Physical AI, and PR wings", href: "/wings" },
  { id: "nav-lab", title: "Virtual Lab & Workbenches", category: "Navigation", description: "Pinouts, telemetry streams, and hardware tools", href: "/lab" },
  { id: "nav-notes", title: "Engineering Notes & Publications", category: "Navigation", description: "PCB teardowns, firmware specs, and lab reports", href: "/notes" },
  { id: "nav-offline", title: "Offline Emergency Lab Reference", category: "Navigation", description: "Cached I2C pinouts, baud rates, and resistor codes", href: "/offline" },
  { id: "nav-team", title: "Core Engineering Team", category: "Navigation", description: "Club leadership, heads, and members", href: "/team" },
  { id: "nav-join", title: "Join Intel IoT Club", category: "Navigation", description: "Membership application and onboarding tracks", href: "/join" },
  { id: "nav-contact", title: "Contact & Official Channels", category: "Navigation", description: "GitHub org, queries, and lab location", href: "/contact" },

  // Projects
  { id: "proj-grocery", title: "Smart Grocery Basket", category: "Projects", description: "ESP32-WROOM-32, GM65 Barcode Scanner, WebSockets", href: "/projects#smart-grocery-basket", keywords: ["esp32", "barcode", "gm65", "cart"] },
  { id: "proj-bicycle", title: "Bicycle Stand Locker", category: "Projects", description: "ESP32, 12V Solenoid Actuator, MQTT, IRLZ44N MOSFET", href: "/projects#bicycle-stand-locker", keywords: ["solenoid", "mosfet", "lock", "bike"] },

  // Wings
  { id: "wing-ai", title: "AI & Software Wing", category: "Wings", description: "Autonomous agents, backend infrastructure, developer tooling", href: "/wings#ai-software", keywords: ["pytorch", "nextjs", "docker", "fastapi"] },
  { id: "wing-physical", title: "Physical AI Wing", category: "Wings", description: "Embedded firmware, ROS2 robotics, edge TinyML, cyber-physical", href: "/wings#physical-ai", keywords: ["ros2", "tinyml", "esp32", "freertos"] },
  { id: "wing-pr", title: "PR & Community Wing", category: "Wings", description: "Hackathons, symposiums, industry partnerships, design", href: "/wings#pr", keywords: ["outreach", "figma", "sponsorship"] },

  // Tools & Quick Actions
  { id: "tool-resistor", title: "Resistor Color-Code Calculator", category: "Tools", description: "Calculate 4-band and 5-band resistance values live", href: "/offline#resistor-calculator", keywords: ["resistor", "calculator", "color code", "ohms"] },
  { id: "tool-uart", title: "UART Baud Rate & Framing Error Simulator", category: "Tools", description: "Calculate UBRR registers, clock prescalers, and 8N1 serial frames", href: "/offline#uart-calculator", keywords: ["uart", "baud", "serial", "framing error"] },
  { id: "tool-bom", title: "BOM Procurement & Batch Cost Estimator", category: "Tools", description: "Calculate 1x, 10x, and 100x hardware prototype unit economics", href: "/projects#bom-explorer", keywords: ["bom", "cost", "pricing", "components"] },
  { id: "tool-pinout", title: "Microcontroller Pinout Multiplexer", category: "Tools", description: "Inspect GPIO alternate functions for ESP32 and RP2040", href: "/lab#pinout-workbench", keywords: ["pinout", "gpio", "multiplexing", "pin"] },

  // Lab Hardware / I2C addresses
  { id: "i2c-mpu6050", title: "MPU6050 (0x68 / 0x69)", category: "Lab Hardware", description: "6-Axis IMU (Gyroscope & Accelerometer) I2C peripheral", href: "/offline#i2c-heading", keywords: ["imu", "gyro", "accelerometer", "0x68"] },
  { id: "i2c-bme280", title: "BME280 / BMP280 (0x76 / 0x77)", category: "Lab Hardware", description: "Barometric pressure, temperature, humidity sensor", href: "/offline#i2c-heading", keywords: ["bme280", "bmp280", "temperature", "humidity", "0x76"] },
  { id: "i2c-ssd1306", title: "SSD1306 OLED (0x3C / 0x3D)", category: "Lab Hardware", description: "0.96 inch 128x64 monochrome graphic display", href: "/offline#i2c-heading", keywords: ["oled", "display", "screen", "0x3c"] },
  { id: "i2c-ina219", title: "INA219 Power Monitor (0x40)", category: "Lab Hardware", description: "Bi-directional high-side current and voltage sensor", href: "/offline#i2c-heading", keywords: ["power", "current", "voltage", "0x40"] },

  // Engineering Notes
  { id: "note-rfid", title: "MIFARE Classic 1K RFID Teardown", category: "Engineering Notes", description: "Reverse engineering the campus RFID card and Crypto-1 cipher", href: "/notes", keywords: ["rfid", "nfc", "crypto-1", "mifare"] },
  { id: "note-tinyml", title: "Benchmarking TinyML on ESP32-S3", category: "Engineering Notes", description: "INT8 quantization and inference latency under FreeRTOS", href: "/notes", keywords: ["tinyml", "esp32-s3", "quantization", "latency"] },
  { id: "note-mosfet", title: "Dual-Solenoid Power Stage", category: "Engineering Notes", description: "Flyback diode protection and MOSFET thermal dissipation", href: "/notes", keywords: ["mosfet", "solenoid", "flyback", "thermal"] },
];

export function CommandPalette() {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  // Global Keyboard Trigger (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsOpen((prev) => {
          if (!prev) {
            setQuery("");
            setSelectedIndex(0);
          }
          return !prev;
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Listen to custom dispatch from buttons
  useEffect(() => {
    const handleCustomOpen = () => {
      setQuery("");
      setSelectedIndex(0);
      setIsOpen(true);
    };
    window.addEventListener("open-command-palette", handleCustomOpen);
    return () => window.removeEventListener("open-command-palette", handleCustomOpen);
  }, []);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Filter items
  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return DEFAULT_COMMANDS;
    return DEFAULT_COMMANDS.filter((item) => {
      const matchTitle = item.title.toLowerCase().includes(q);
      const matchDesc = item.description.toLowerCase().includes(q);
      const matchCategory = item.category.toLowerCase().includes(q);
      const matchKeywords = item.keywords?.some((k) => k.toLowerCase().includes(q));
      return matchTitle || matchDesc || matchCategory || matchKeywords;
    });
  }, [query]);

  const activeIndex = Math.min(selectedIndex, Math.max(0, filteredItems.length - 1));

  const handleSelect = useCallback(
    (item: SearchItem) => {
      setIsOpen(false);
      if (item.action) {
        item.action();
      } else if (item.href) {
        router.push(item.href);
      }
    },
    [router]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      setIsOpen(false);
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % Math.max(1, filteredItems.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % Math.max(1, filteredItems.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const current = filteredItems[activeIndex];
      if (current) {
        handleSelect(current);
      }
    }
  };

  // Scroll selected item into view
  useEffect(() => {
    if (listRef.current) {
      const activeEl = listRef.current.querySelector<HTMLElement>(`[data-index="${activeIndex}"]`);
      if (activeEl) {
        activeEl.scrollIntoView({ block: "nearest" });
      }
    }
  }, [activeIndex]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Command Palette"
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4 bg-black/40 backdrop-blur-xs animate-in fade-in duration-150"
      onClick={() => setIsOpen(false)}
    >
      <div
        className="w-full max-w-2xl bg-white border border-[var(--border)] rounded-[var(--radius-md)] shadow-[0_20px_50px_rgba(0,0,0,0.15)] overflow-hidden flex flex-col max-h-[75vh]"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border)] bg-[var(--bg-card)]">
          <Search className="w-5 h-5 text-[var(--text-muted)] shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, project, wing, sensor address (e.g. 0x68), or tool..."
            className="flex-1 bg-transparent text-[var(--text-primary)] text-sm font-[var(--font-body)] placeholder:text-[var(--text-muted)] focus:outline-none"
            aria-autocomplete="list"
            aria-controls="command-palette-results"
          />
          <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-[10px] font-[var(--font-mono)] text-[var(--text-secondary)] bg-[var(--bg-page)] border border-[var(--border)] rounded-[var(--radius-sm)]">
            ESC
          </kbd>
        </div>

        {/* Results List */}
        <div className="flex-1 overflow-y-auto p-2" id="command-palette-results">
          {filteredItems.length === 0 ? (
            <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
              No matching commands or resources found for &quot;<span className="text-[var(--text-primary)] font-semibold">{query}</span>&quot;.
            </div>
          ) : (
            <ul ref={listRef} role="listbox" className="space-y-1">
              {filteredItems.map((item, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <li
                    key={item.id}
                    id={`command-item-${item.id}`}
                    role="option"
                    aria-selected={isSelected}
                    data-index={idx}
                    onClick={() => handleSelect(item)}
                    onMouseEnter={() => setSelectedIndex(idx)}
                    className={[
                      "flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[var(--radius-sm)] cursor-pointer transition-colors duration-100",
                      isSelected
                        ? "bg-[var(--accent-light)]/40 text-[var(--text-primary)] border border-[var(--accent)]/30"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-page)] border border-transparent",
                    ].join(" ")}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="shrink-0 p-1.5 rounded-[var(--radius-sm)] bg-white border border-[var(--border)] text-[var(--accent)] shadow-xs">
                        {item.category === "Projects" && <Cpu className="w-4 h-4" />}
                        {item.category === "Wings" && <Layers className="w-4 h-4" />}
                        {item.category === "Tools" && <Zap className="w-4 h-4" />}
                        {item.category === "Lab Hardware" && <Radio className="w-4 h-4" />}
                        {item.category === "Engineering Notes" && <BookOpen className="w-4 h-4" />}
                        {item.category === "Navigation" && <Sparkles className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[var(--text-primary)] font-[var(--font-heading)] truncate">
                            {item.title}
                          </span>
                          <span className="text-[10px] font-[var(--font-mono)] px-1.5 py-0.5 rounded-[var(--radius-sm)] bg-[var(--bg-page)] text-[var(--text-secondary)] border border-[var(--border)] shrink-0">
                            {item.category}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] truncate">
                          {item.description}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2">
                      {isSelected && (
                        <span className="flex items-center gap-1 text-[11px] font-[var(--font-mono)] text-[var(--accent)]">
                          <span>Select</span>
                          <CornerDownLeft className="w-3 h-3" />
                        </span>
                      )}
                      <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)]" />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer info bar */}
        <div className="px-4 py-2 border-t border-[var(--border)] bg-[var(--bg-card)] flex items-center justify-between text-[11px] font-[var(--font-mono)] text-[var(--text-secondary)]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Open</span>
            <span>ESC Dismiss</span>
          </div>
          <span>Intel IoT Club OS</span>
        </div>
      </div>
    </div>
  );
}
