import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";

export const metadata: Metadata = {
  title: "Offline Lab Reference",
  description:
    "Offline emergency quick reference guide for electronics lab work, microcontroller I2C addresses, digital logic voltage levels, and UART communication standards.",
};

const I2C_DEVICES = [
  { device: "MPU6050", address: "0x68 / 0x69", function: "6-Axis IMU (Gyroscope & Accelerometer)", note: "0x68 when AD0 is GND; 0x69 when AD0 is 3.3V" },
  { device: "BME280 / BMP280", address: "0x76 / 0x77", function: "Barometric Pressure, Temp, Humidity", note: "Default SDO is GND (0x76); pull to VCC for 0x77" },
  { device: "SSD1306", address: "0x3C / 0x3D", function: "128x64 / 128x32 Monochrome OLED", note: "Commonly 0x3C on 0.96 inch I2C breakout modules" },
  { device: "INA219", address: "0x40 - 0x45", function: "Bi-directional High-side Current / Power", note: "Selectable via A0/A1 solder jumpers (default 0x40)" },
  { device: "ADS1115", address: "0x48 - 0x4B", function: "16-Bit 4-Channel Precision ADC", note: "0x48 (ADDR to GND), 0x49 (ADDR to VDD)" },
  { device: "DS3231", address: "0x68", function: "High-Precision Real Time Clock (RTC)", note: "Dedicated factory address; EEPROM is usually 0x57" },
  { device: "PCF8574", address: "0x27 / 0x3F", function: "8-Bit Remote I/O Expander (16x2 LCD)", note: "0x27 for PCF8574, 0x3F for PCF8574A" },
];

const LOGIC_LEVELS = [
  { standard: "5V TTL", vLowMax: "0.8 V", vHighMin: "2.0 V", vOutLow: "0.4 V", vOutHigh: "2.4 V", notes: "Standard 74LS series and legacy microcontrollers" },
  { standard: "5V CMOS", vLowMax: "1.5 V", vHighMin: "3.5 V", vOutLow: "0.05 V", vOutHigh: "4.95 V", notes: "ATmega328P / Arduino Uno 5V rails" },
  { standard: "3.3V LVTTL / CMOS", vLowMax: "0.8 V", vHighMin: "2.0 V", vOutLow: "0.4 V", vOutHigh: "2.4 V", notes: "ESP32, RP2040, STM32. Requires level shifter from 5V inputs" },
  { standard: "1.8V CMOS", vLowMax: "0.63 V", vHighMin: "1.17 V", vOutLow: "0.45 V", vOutHigh: "1.35 V", notes: "Ultra-low-power sensors, MIPI-CSI, FPGA I/O banks" },
];

const BAUD_RATES = [
  { rate: "9600", typicalUse: "Standard serial debug, GPS modules (NMEA default)" },
  { rate: "19200", typicalUse: "Legacy industrial modems, long cable runs" },
  { rate: "38400", typicalUse: "Bluetooth HC-05 AT command configuration" },
  { rate: "57600", typicalUse: "Bootloaders and Arduino Pro Mini programming" },
  { rate: "115200", typicalUse: "ESP32 / ESP8266 default flash, ROS2 micro-XRCE-DDS" },
  { rate: "921600", typicalUse: "High-speed camera telemetry and RTOS crash dumps" },
];

export default function OfflinePage() {
  return (
    <>
      <Header />
      <main id="main-content" tabIndex={-1} className="bg-[var(--bg-page)] min-h-[calc(100vh-16rem)]">
        {/* Offline Status & Hero Block */}
        <header className="bg-[var(--bg-card)] border-b border-[var(--border)]">
          <div className="mx-auto px-6 pt-12 pb-8 max-w-[var(--container-max)]">
            <Breadcrumbs pathname="/offline" />

            <div className="flex items-center gap-2 mb-3">
              <span className="font-[var(--font-mono)] text-xs text-[var(--accent)]">00 offline</span>
              <span className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">/ lab emergency reference</span>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
              <h1 className="font-[var(--font-heading)] font-extrabold text-[40px] sm:text-[56px] leading-[1.07] tracking-[-0.02em] text-[var(--text-primary)]">
                Offline lab reference
              </h1>

              {/* Offline reload client action */}
              <form action="javascript:location.reload()">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-3.5 py-2 bg-white hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)] border border-[var(--border)] hover:border-[var(--accent)] rounded-[var(--radius-sm)] text-xs font-[var(--font-mono)] transition-colors shadow-xs cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                >
                  <svg
                    className="w-3.5 h-3.5 text-[var(--accent)]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="23 4 23 10 17 10" />
                    <polyline points="1 20 1 14 7 14" />
                    <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
                  </svg>
                  Retry connection
                </button>
              </form>
            </div>

            <p className="font-[var(--font-body)] text-[18px] leading-[28px] text-[var(--text-secondary)] max-w-[var(--measure)]">
              You are viewing the offline emergency workbench cheat sheet. This reference
              is cached locally on your device and remains fully accessible without internet
              access in basements, hardware labs, and test fields.
            </p>

            <div className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 bg-[var(--bg-page)] border border-[var(--border)] rounded-[var(--radius-sm)] text-xs font-[var(--font-mono)] text-[var(--text-secondary)]">
              <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block" />
              <span>Service worker cached / Ready for offline hardware hacking</span>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <div className="mx-auto px-6 py-12 max-w-[var(--container-max)] space-y-12">
          {/* Section 1: Default I2C Addresses */}
          <section aria-labelledby="i2c-heading">
            <div className="grid grid-cols-1 md:grid-cols-[var(--label-col)_1fr] gap-6">
              <div>
                <h2 id="i2c-heading" className="font-[var(--font-heading)] font-bold text-xl text-[var(--text-primary)] mb-2">
                  I2C peripheral addresses
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Standard 7-bit hex slave addresses for common sensors and actuators used in club projects.
                </p>
              </div>

              <div
                tabIndex={0}
                role="region"
                aria-label="I2C peripheral addresses table"
                className="overflow-x-auto bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-card-hover)] border-b border-[var(--border)]">
                    <tr>
                      <th scope="col" className="p-3.5 font-[var(--font-mono)] font-semibold text-[var(--text-primary)]">Device</th>
                      <th scope="col" className="p-3.5 font-[var(--font-mono)] font-semibold text-[var(--accent)]">7-Bit Hex Address</th>
                      <th scope="col" className="p-3.5 font-[var(--font-mono)] font-semibold text-[var(--text-primary)]">Function</th>
                      <th scope="col" className="p-3.5 font-[var(--font-mono)] font-semibold text-[var(--text-secondary)]">Hardware Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {I2C_DEVICES.map((dev) => (
                      <tr key={dev.device} className="hover:bg-[var(--bg-card-hover)]/60 transition-colors">
                        <td className="p-3.5 font-[var(--font-mono)] text-[var(--text-primary)] font-semibold">{dev.device}</td>
                        <td className="p-3.5 font-[var(--font-mono)] text-[var(--accent)] font-medium">{dev.address}</td>
                        <td className="p-3.5 text-[var(--text-primary)]">{dev.function}</td>
                        <td className="p-3.5 text-[var(--text-secondary)]">{dev.note}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Section 2: Logic Voltage Levels */}
          <section aria-labelledby="logic-heading" className="pt-8 border-t border-[var(--border)]">
            <div className="grid grid-cols-1 md:grid-cols-[var(--label-col)_1fr] gap-6">
              <div>
                <h2 id="logic-heading" className="font-[var(--font-heading)] font-bold text-xl text-[var(--text-primary)] mb-2">
                  Logic voltage levels
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Input and output threshold levels across common digital IC logic families.
                </p>
              </div>

              <div
                tabIndex={0}
                role="region"
                aria-label="Logic voltage levels table"
                className="overflow-x-auto bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-card-hover)] border-b border-[var(--border)]">
                    <tr>
                      <th scope="col" className="p-3.5 font-[var(--font-mono)] font-semibold text-[var(--text-primary)]">Standard</th>
                      <th scope="col" className="p-3.5 font-[var(--font-mono)] font-semibold text-[var(--text-secondary)]">V_IL (max)</th>
                      <th scope="col" className="p-3.5 font-[var(--font-mono)] font-semibold text-[var(--accent)]">V_IH (min)</th>
                      <th scope="col" className="p-3.5 font-[var(--font-mono)] font-semibold text-[var(--text-secondary)]">V_OL (max)</th>
                      <th scope="col" className="p-3.5 font-[var(--font-mono)] font-semibold text-[var(--text-primary)]">V_OH (min)</th>
                      <th scope="col" className="p-3.5 font-[var(--font-mono)] font-semibold text-[var(--text-secondary)]">Application Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {LOGIC_LEVELS.map((lvl) => (
                      <tr key={lvl.standard} className="hover:bg-[var(--bg-card-hover)]/60 transition-colors">
                        <td className="p-3.5 font-[var(--font-mono)] text-[var(--text-primary)] font-semibold">{lvl.standard}</td>
                        <td className="p-3.5 font-[var(--font-mono)] text-[var(--text-secondary)]">{lvl.vLowMax}</td>
                        <td className="p-3.5 font-[var(--font-mono)] text-[var(--accent)] font-medium">{lvl.vHighMin}</td>
                        <td className="p-3.5 font-[var(--font-mono)] text-[var(--text-secondary)]">{lvl.vOutLow}</td>
                        <td className="p-3.5 font-[var(--font-mono)] text-[var(--text-primary)]">{lvl.vOutHigh}</td>
                        <td className="p-3.5 text-[var(--text-secondary)]">{lvl.notes}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Section 3: UART Wiring & Baud Rates */}
          <section aria-labelledby="uart-heading" className="pt-8 pb-12 border-t border-[var(--border)]">
            <div className="grid grid-cols-1 md:grid-cols-[var(--label-col)_1fr] gap-6">
              <div>
                <h2 id="uart-heading" className="font-[var(--font-heading)] font-bold text-xl text-[var(--text-primary)] mb-2">
                  UART serial wiring &amp; baud rates
                </h2>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed mb-4">
                  Asynchronous serial protocol guidelines for board bring-up and debug sessions.
                </p>
                <div className="p-4 bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-md)] text-xs space-y-2 shadow-xs">
                  <span className="font-[var(--font-mono)] text-[var(--accent)] font-semibold block">Essential Wiring Checklist:</span>
                  <p className="text-[var(--text-secondary)] leading-normal">
                    1. <strong className="text-[var(--text-primary)] font-semibold">TX to RX Crossover:</strong> Connect Microcontroller TX to USB-UART RX, and RX to TX.
                  </p>
                  <p className="text-[var(--text-secondary)] leading-normal">
                    2. <strong className="text-[var(--text-primary)] font-semibold">Common Ground:</strong> GND must be connected between both devices to establish shared voltage reference.
                  </p>
                  <p className="text-[var(--text-secondary)] leading-normal">
                    3. <strong className="text-[var(--text-primary)] font-semibold">Voltage Matching:</strong> Do not feed 5V UART signals directly into 3.3V GPIOs without a resistor divider or level shifter.
                  </p>
                </div>
              </div>

              <div
                tabIndex={0}
                role="region"
                aria-label="UART standard baud rates table"
                className="overflow-x-auto bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <table className="w-full text-left text-xs">
                  <thead className="bg-[var(--bg-card-hover)] border-b border-[var(--border)]">
                    <tr>
                      <th scope="col" className="p-3.5 font-[var(--font-mono)] font-semibold text-[var(--text-primary)]">Baud Rate</th>
                      <th scope="col" className="p-3.5 font-[var(--font-mono)] font-semibold text-[var(--text-secondary)]">Standard Use Case</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border)]">
                    {BAUD_RATES.map((br) => (
                      <tr key={br.rate} className="hover:bg-[var(--bg-card-hover)]/60 transition-colors">
                        <td className="p-3.5 font-[var(--font-mono)] text-[var(--accent)] font-semibold">{br.rate} bps</td>
                        <td className="p-3.5 text-[var(--text-primary)]">{br.typicalUse}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
