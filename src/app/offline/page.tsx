import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";

export const metadata: Metadata = {
  title: "Offline Lab Reference",
  description:
    "Offline emergency quick reference guide for electronics lab work, microcontroller I2C addresses, resistor color codes, logic levels, and UART wiring.",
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

const RESISTOR_CODES = [
  { color: "Black", digit: "0", multiplier: "1 Ω", tolerance: "—", swatch: "bg-[#000000] border-border" },
  { color: "Brown", digit: "1", multiplier: "10 Ω", tolerance: "±1%", swatch: "bg-[#8B4513]" },
  { color: "Red", digit: "2", multiplier: "100 Ω", tolerance: "±2%", swatch: "bg-[#D9381E]" },
  { color: "Orange", digit: "3", multiplier: "1 kΩ", tolerance: "—", swatch: "bg-[#E67E22]" },
  { color: "Yellow", digit: "4", multiplier: "10 kΩ", tolerance: "—", swatch: "bg-[#F1C40F]" },
  { color: "Green", digit: "5", multiplier: "100 kΩ", tolerance: "±0.5%", swatch: "bg-[#27AE60]" },
  { color: "Blue", digit: "6", multiplier: "1 MΩ", tolerance: "±0.25%", swatch: "bg-[#2980B9]" },
  { color: "Violet", digit: "7", multiplier: "10 MΩ", tolerance: "±0.1%", swatch: "bg-[#8E44AD]" },
  { color: "Gray", digit: "8", multiplier: "100 MΩ", tolerance: "±0.05%", swatch: "bg-[#7F8C8D]" },
  { color: "White", digit: "9", multiplier: "1 GΩ", tolerance: "—", swatch: "bg-[#ECF0F1]" },
  { color: "Gold", digit: "—", multiplier: "0.1 Ω", tolerance: "±5%", swatch: "bg-[#D4AF37]" },
  { color: "Silver", digit: "—", multiplier: "0.01 Ω", tolerance: "±10%", swatch: "bg-[#BDC3C7]" },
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
      <main>
        {/* Offline Status & Hero */}
        <section
          aria-label="Offline lab reference overview"
          className="mx-auto px-6 pt-16 pb-10 max-w-[var(--container-max)]"
        >
          <Breadcrumbs pathname="/offline" />

          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-xs text-accent">00 offline</span>
            <span className="font-mono text-xs text-muted">/ lab emergency reference</span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
            <h1 className="font-display text-ink leading-tight text-[length:var(--text-h1)]">
              Offline lab reference
            </h1>

            {/* Offline reload client action */}
            <form action="javascript:location.reload()">
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-3.5 py-2 bg-surface hover:bg-accent-dim text-ink border border-border hover:border-accent rounded-[var(--radius-control)] text-xs font-mono transition-colors focus-visible:outline-2 focus-visible:outline-accent"
              >
                <svg
                  className="w-3.5 h-3.5 text-accent"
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

          <p className="text-muted text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]">
            You are viewing the offline emergency workbench cheat sheet. This reference
            is cached locally on your device and remains fully accessible without internet
            access in basements, hardware labs, and test fields.
          </p>

          <div className="mt-6 inline-flex items-center gap-2 px-3 py-1.5 bg-surface border border-border rounded-[var(--radius-control)] text-xs font-mono text-muted">
            <span className="w-2 h-2 rounded-full bg-accent inline-block" />
            <span>Service worker cached / Ready for offline hardware hacking</span>
          </div>
        </section>

        {/* Section 1: Default I2C Addresses */}
        <section
          aria-labelledby="i2c-heading"
          className="mx-auto px-6 py-8 border-t border-border max-w-[var(--container-max)]"
        >
          <div className="grid grid-cols-1 md:grid-cols-[var(--label-col)_1fr] gap-6">
            <div>
              <h2 id="i2c-heading" className="font-display text-ink text-[length:var(--text-h2)] mb-2">
                I2C peripheral addresses
              </h2>
              <p className="text-xs text-muted leading-relaxed">
                Standard 7-bit hex slave addresses for common sensors and actuators used in club projects.
              </p>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="I2C peripheral addresses table"
              className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-panel)]"
            >
              <table className="w-full text-left text-xs border border-border">
                <thead className="bg-surface border-b border-border">
                  <tr>
                    <th scope="col" className="p-3 font-mono font-medium text-ink">Device</th>
                    <th scope="col" className="p-3 font-mono font-medium text-accent">7-Bit Hex Address</th>
                    <th scope="col" className="p-3 font-mono font-medium text-ink">Function</th>
                    <th scope="col" className="p-3 font-mono font-medium text-muted">Hardware Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {I2C_DEVICES.map((dev) => (
                    <tr key={dev.device} className="hover:bg-surface/50">
                      <td className="p-3 font-mono text-ink font-medium">{dev.device}</td>
                      <td className="p-3 font-mono text-accent">{dev.address}</td>
                      <td className="p-3 text-ink">{dev.function}</td>
                      <td className="p-3 text-muted">{dev.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Section 2: Resistor Color Codes */}
        <section
          aria-labelledby="resistor-heading"
          className="mx-auto px-6 py-8 border-t border-border max-w-[var(--container-max)]"
        >
          <div className="grid grid-cols-1 md:grid-cols-[var(--label-col)_1fr] gap-6">
            <div>
              <h2 id="resistor-heading" className="font-display text-ink text-[length:var(--text-h2)] mb-2">
                Resistor color codes
              </h2>
              <p className="text-xs text-muted leading-relaxed mb-3">
                Quick decode guide for 4-band and 5-band axial through-hole resistors.
              </p>
              <div className="p-3 bg-surface border border-border rounded-[var(--radius-panel)] text-xs text-muted">
                <span className="font-mono text-ink block mb-1">Calculation rule:</span>
                <span className="block mb-1">4-band: [Band 1][Band 2] × [Multiplier] ± [Tolerance]</span>
                <span className="block">5-band: [Band 1][Band 2][Band 3] × [Multiplier] ± [Tolerance]</span>
              </div>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="Resistor color codes table"
              className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-panel)]"
            >
              <table className="w-full text-left text-xs border border-border">
                <thead className="bg-surface border-b border-border">
                  <tr>
                    <th scope="col" className="p-3 font-mono font-medium text-ink">Color Band</th>
                    <th scope="col" className="p-3 font-mono font-medium text-ink">Significant Digit</th>
                    <th scope="col" className="p-3 font-mono font-medium text-accent">Multiplier</th>
                    <th scope="col" className="p-3 font-mono font-medium text-muted">Tolerance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {RESISTOR_CODES.map((rc) => (
                    <tr key={rc.color} className="hover:bg-surface/50">
                      <td className="p-3 font-mono text-ink flex items-center gap-2.5">
                        <span className={`w-3 h-3 rounded-full border border-border/40 ${rc.swatch}`} />
                        <span>{rc.color}</span>
                      </td>
                      <td className="p-3 font-mono text-ink">{rc.digit}</td>
                      <td className="p-3 font-mono text-accent">{rc.multiplier}</td>
                      <td className="p-3 font-mono text-muted">{rc.tolerance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Section 3: Logic Voltage Levels */}
        <section
          aria-labelledby="logic-heading"
          className="mx-auto px-6 py-8 border-t border-border max-w-[var(--container-max)]"
        >
          <div className="grid grid-cols-1 md:grid-cols-[var(--label-col)_1fr] gap-6">
            <div>
              <h2 id="logic-heading" className="font-display text-ink text-[length:var(--text-h2)] mb-2">
                Logic voltage levels
              </h2>
              <p className="text-xs text-muted leading-relaxed">
                Input and output threshold levels across common digital IC logic families.
              </p>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="Logic voltage levels table"
              className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-panel)]"
            >
              <table className="w-full text-left text-xs border border-border">
                <thead className="bg-surface border-b border-border">
                  <tr>
                    <th scope="col" className="p-3 font-mono font-medium text-ink">Standard</th>
                    <th scope="col" className="p-3 font-mono font-medium text-muted">V_IL (max)</th>
                    <th scope="col" className="p-3 font-mono font-medium text-accent">V_IH (min)</th>
                    <th scope="col" className="p-3 font-mono font-medium text-muted">V_OL (max)</th>
                    <th scope="col" className="p-3 font-mono font-medium text-ink">V_OH (min)</th>
                    <th scope="col" className="p-3 font-mono font-medium text-muted">Application Notes</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {LOGIC_LEVELS.map((lvl) => (
                    <tr key={lvl.standard} className="hover:bg-surface/50">
                      <td className="p-3 font-mono text-ink font-medium">{lvl.standard}</td>
                      <td className="p-3 font-mono text-muted">{lvl.vLowMax}</td>
                      <td className="p-3 font-mono text-accent">{lvl.vHighMin}</td>
                      <td className="p-3 font-mono text-muted">{lvl.vOutLow}</td>
                      <td className="p-3 font-mono text-ink">{lvl.vOutHigh}</td>
                      <td className="p-3 text-muted">{lvl.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Section 4: UART Wiring & Baud Rates */}
        <section
          aria-labelledby="uart-heading"
          className="mx-auto px-6 pb-24 border-t border-border max-w-[var(--container-max)]"
        >
          <div className="grid grid-cols-1 md:grid-cols-[var(--label-col)_1fr] gap-6 pt-8">
            <div>
              <h2 id="uart-heading" className="font-display text-ink text-[length:var(--text-h2)] mb-2">
                UART serial wiring &amp; baud rates
              </h2>
              <p className="text-xs text-muted leading-relaxed mb-4">
                Asynchronous serial protocol guidelines for board bring-up and debug sessions.
              </p>
              <div className="p-3.5 bg-surface border border-border rounded-[var(--radius-panel)] text-xs space-y-2">
                <span className="font-mono text-accent font-medium block">Essential Wiring Checklist:</span>
                <p className="text-muted leading-normal">
                  1. <strong className="text-ink">TX to RX Crossover:</strong> Connect Microcontroller TX to USB-UART RX, and RX to TX.
                </p>
                <p className="text-muted leading-normal">
                  2. <strong className="text-ink">Common Ground:</strong> GND must be connected between both devices to establish shared voltage reference.
                </p>
                <p className="text-muted leading-normal">
                  3. <strong className="text-ink">Voltage Matching:</strong> Do not feed 5V UART signals directly into 3.3V GPIOs without a resistor divider or level shifter.
                </p>
              </div>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="UART standard baud rates table"
              className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-panel)]"
            >
              <table className="w-full text-left text-xs border border-border">
                <thead className="bg-surface border-b border-border">
                  <tr>
                    <th scope="col" className="p-3 font-mono font-medium text-ink">Baud Rate</th>
                    <th scope="col" className="p-3 font-mono font-medium text-muted">Standard Use Case</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {BAUD_RATES.map((br) => (
                    <tr key={br.rate} className="hover:bg-surface/50">
                      <td className="p-3 font-mono text-accent font-medium">{br.rate} bps</td>
                      <td className="p-3 text-ink">{br.typicalUse}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
