## Overview & Objective

IoT engineers frequently interface raw analog and digital sensors (e.g. NTC thermistors, strain gauge load cells, photoresistors, RTDs) that output non-linear ADC values (0–4095 on 12-bit ADCs like ESP32 or 0–1023 on Arduino). To convert these raw counts into engineering units (°C, kg, Lux, kPa), engineers apply polynomial calibration curves or empirical transfer equations (like the Steinhart-Hart equation for thermistors).

Implement an interactive **Sensor Calibration Studio & Transfer Function Curve Playground** (`SensorCalibrationStudio.tsx`) on `/lab`. This workbench allows trainees and hardware engineers to choose sensors, inspect live SVG calibration curves, tune calibration points, view calculated mathematical regression coefficients, and export production-ready C/C++ firmware conversion functions.

---

## File Structure & Placement

- Component: `src/components/SensorCalibrationStudio.tsx`
- Preset Data: `content/sensor-calibration.json`
- Target Page: Mount as a dedicated tab/workbench section on `src/app/lab/page.tsx`

---

## Data Schema (`content/sensor-calibration.json`)

```json
[
  {
    "id": "ntc-10k-thermistor",
    "name": "NTC 10kΩ Thermistor (B3950)",
    "category": "Temperature",
    "adcResolutionBits": 12,
    "inputVoltage": 3.3,
    "referenceResistorOhms": 10000,
    "unit": "°C",
    "defaultPoints": [
      { "rawAdc": 3520, "measured": 0.0 },
      { "rawAdc": 2780, "measured": 25.0 },
      { "rawAdc": 1960, "measured": 50.0 },
      { "rawAdc": 1180, "measured": 75.0 },
      { "rawAdc": 640, "measured": 100.0 }
    ],
    "modelType": "steinhart-hart",
    "description": "Standard 10k NTC thermistor in voltage divider configuration with a 10kΩ 1% pull-up."
  },
  {
    "id": "hx711-load-cell",
    "name": "5kg Micro Load Cell (HX711 24-bit)",
    "category": "Force / Weight",
    "adcResolutionBits": 24,
    "inputVoltage": 5.0,
    "referenceResistorOhms": 0,
    "unit": "grams",
    "defaultPoints": [
      { "rawAdc": 84200, "measured": 0.0 },
      { "rawAdc": 294500, "measured": 500.0 },
      { "rawAdc": 504800, "measured": 1000.0 },
      { "rawAdc": 925400, "measured": 2000.0 }
    ],
    "modelType": "linear",
    "description": "Wheatstone bridge strain gauge load cell with 2-point zero-tare linear calibration."
  },
  {
    "id": "ldr-photoresistor",
    "name": "GL5528 Analog LDR Light Sensor",
    "category": "Illuminance",
    "adcResolutionBits": 12,
    "inputVoltage": 3.3,
    "referenceResistorOhms": 10000,
    "unit": "Lux",
    "defaultPoints": [
      { "rawAdc": 4000, "measured": 1.0 },
      { "rawAdc": 3200, "measured": 10.0 },
      { "rawAdc": 1800, "measured": 100.0 },
      { "rawAdc": 750, "measured": 500.0 },
      { "rawAdc": 380, "measured": 1000.0 }
    ],
    "modelType": "polynomial",
    "description": "Photoresistor with logarithmic illuminance transfer function."
  }
]
```

---

## Interactive Requirements & Features

1. **Preset Sensor Selector**:
   - Radio buttons or select control with badge for sensor category (`Temperature`, `Force / Weight`, `Illuminance`).
2. **Interactive Calibration Data Table**:
   - Table displaying Raw ADC counts vs Measured Physical Units.
   - Ability to edit values inline or add/remove calibration points.
   - "Reset to Defaults" button for quick rollback.
3. **Responsive Vector SVG Curve Plotter**:
   - Custom SVG (do NOT use heavy charting libraries) rendering:
     - Grid axes with labels (`Raw ADC` on X-axis, Physical Units on Y-axis).
     - Scatter points for measured data with hover tooltip showing `(ADC: x, Val: y)`.
     - Smooth polynomial or piece-wise linear fitted trendline plotted through the points.
4. **Live Regression & Formula Display**:
   - Calculates and displays live fitted coefficients:
     - For linear: Slope `m`, Offset `c`, and $R^2$ determination coefficient.
     - For Steinhart-Hart / Polynomial: Calculated parameters $A, B, C$.
5. **Firmware Code Generator & Copy-to-Clipboard**:
   - Generates production-ready C/Arduino code using the calculated coefficients:
     ```c
     float adc_to_temperature(uint16_t raw_adc) {
         // Calibrated transfer function
         float voltage = (raw_adc / 4095.0f) * 3.3f;
         // ...
         return result;
     }
     ```
   - One-click "Copy C Snippet" button with accessible confirmation toast.

---

## Design System Constraints (`CLAUDE.md`)

- All colors MUST trace to `tokens.css`:
  - Backgrounds: `var(--surface)`, `var(--bg)`
  - Borders: `var(--border)`
  - Accents: `var(--accent)`, `var(--accent-dim)`
  - Text: `var(--ink)`, `var(--muted)`
- No emojis as icons (use inline SVGs with `currentColor`).
- Fully keyboard-accessible controls and visible focus indicators (`focus-visible:outline-accent`).
- Must render cleanly down to 360px mobile viewport without horizontal scroll.

---

## Acceptance Criteria

- [ ] `src/components/SensorCalibrationStudio.tsx` and `content/sensor-calibration.json` created.
- [ ] Mounted cleanly on `/lab` with responsive layout.
- [ ] SVG plot scales cleanly and handles point editing reactively.
- [ ] `pnpm lint` passes with 0 errors and 0 warnings.
- [ ] `pnpm typecheck` passes with 0 errors.
- [ ] `pnpm verify:docs` passes.
- [ ] `pnpm build` completes with 0 errors.
