"use client";

import { useState, useMemo, useCallback } from "react";
import projectBomsData from "@/content/project-boms.json";
import { useUsdInrRate } from "@/src/hooks/useUsdInrRate";

export interface BomComponent {
  designator: string;
  name: string;
  category: string;
  footprint: string;
  quantity: number;
  unitPriceInr: number;
  supplier: string;
  inStock: boolean;
  leadTimeDays: number;
}

export interface ProjectBom {
  projectId: string;
  projectTitle: string;
  currencyBase: string;
  components: BomComponent[];
}

export type Currency = "INR" | "USD";

export interface BatchTier {
  id: string;
  label: string;
  sublabel: string;
  multiplier: number;
  discountRate: number;
}

export const BATCH_TIERS: BatchTier[] = [
  {
    id: "1x",
    label: "1x Prototype",
    sublabel: "Full unit price, 1x quantity",
    multiplier: 1,
    discountRate: 0,
  },
  {
    id: "10x",
    label: "10x Small Batch",
    sublabel: "12% volume discount",
    multiplier: 10,
    discountRate: 0.12,
  },
  {
    id: "100x",
    label: "100x Pilot Run",
    sublabel: "25% volume discount",
    multiplier: 100,
    discountRate: 0.25,
  },
];

const ALL_PROJECTS: ProjectBom[] = projectBomsData as ProjectBom[];

interface ProjectBomEstimatorProps {
  initialProjectId?: string;
}

export function ProjectBomEstimator({ initialProjectId }: ProjectBomEstimatorProps) {
  const { rate: usdToInrRate, isLive: isRateLive } = useUsdInrRate();
  const [selectedProjectId, setSelectedProjectId] = useState<string>(
    () => initialProjectId || ALL_PROJECTS[0]?.projectId || ""
  );
  const [selectedTierId, setSelectedTierId] = useState<string>("1x");
  const [currency, setCurrency] = useState<Currency>("INR");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");

  const currentProject = useMemo(() => {
    return (
      ALL_PROJECTS.find((p) => p.projectId === selectedProjectId) ||
      ALL_PROJECTS[0]
    );
  }, [selectedProjectId]);

  const activeTier = useMemo(() => {
    return BATCH_TIERS.find((t) => t.id === selectedTierId) || BATCH_TIERS[0];
  }, [selectedTierId]);

  /* Format currency amounts */
  const formatPrice = useCallback(
    (priceInr: number): string => {
      if (currency === "USD") {
        const usdVal = priceInr / usdToInrRate;
        return `$${usdVal.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`;
      }
      return `₹${priceInr.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    },
    [currency, usdToInrRate]
  );

  /* Derive available categories for the active project */
  const categoryOptions = useMemo(() => {
    if (!currentProject) return ["All"];
    const basePills = [
      "All",
      "MCU / Wireless",
      "Sensor",
      "Power Management",
      "Fabrication",
    ];
    const projectCategories = new Set(
      currentProject.components.map((c) => c.category)
    );
    const extraCategories: string[] = [];
    projectCategories.forEach((cat) => {
      if (
        !basePills.includes(cat) &&
        cat !== "RF / Wireless" // RF / Wireless maps under MCU / Wireless
      ) {
        extraCategories.push(cat);
      }
    });
    return [...basePills, ...extraCategories];
  }, [currentProject]);

  /* Filter components according to category pill */
  const filteredComponents = useMemo(() => {
    if (!currentProject) return [];
    if (selectedCategory === "All") {
      return currentProject.components;
    }
    if (selectedCategory === "MCU / Wireless") {
      return currentProject.components.filter(
        (c) => c.category === "MCU / Wireless" || c.category === "RF / Wireless"
      );
    }
    return currentProject.components.filter((c) => c.category === selectedCategory);
  }, [currentProject, selectedCategory]);

  /* Calculate rollups */
  const rollups = useMemo(() => {
    if (!currentProject) {
      return {
        baseUnitCost: 0,
        discountedUnitCost: 0,
        totalBatchCost: 0,
        totalSavings: 0,
        totalPartsInBatch: 0,
      };
    }

    const baseUnitCost = currentProject.components.reduce(
      (sum, c) => sum + c.quantity * c.unitPriceInr,
      0
    );

    const discountedUnitCost = currentProject.components.reduce((sum, c) => {
      const discountedUnit = c.unitPriceInr * (1 - activeTier.discountRate);
      return sum + c.quantity * discountedUnit;
    }, 0);

    const totalBatchCost = discountedUnitCost * activeTier.multiplier;
    const baseBatchCost = baseUnitCost * activeTier.multiplier;
    const totalSavings = baseBatchCost - totalBatchCost;
    const totalPartsInBatch = currentProject.components.reduce(
      (sum, c) => sum + c.quantity * activeTier.multiplier,
      0
    );

    return {
      baseUnitCost,
      discountedUnitCost,
      totalBatchCost,
      totalSavings,
      totalPartsInBatch,
    };
  }, [currentProject, activeTier]);

  /* Client-side CSV download handler */
  const handleExportCsv = useCallback(() => {
    if (!currentProject) return;

    const headers = [
      "Designator",
      "Component",
      "Footprint",
      "Quantity",
      "Unit_Price",
      "Extended_Price",
      "Supplier",
    ];

    const rows = filteredComponents.map((c) => {
      const qty = c.quantity * activeTier.multiplier;
      const discountedUnitInr = c.unitPriceInr * (1 - activeTier.discountRate);
      const extendedInr = qty * discountedUnitInr;

      const unitPriceVal =
        currency === "USD"
          ? (discountedUnitInr / usdToInrRate).toFixed(2)
          : discountedUnitInr.toFixed(2);

      const extendedPriceVal =
        currency === "USD"
          ? (extendedInr / usdToInrRate).toFixed(2)
          : extendedInr.toFixed(2);

      const safeComponent = `"${c.name.replace(/"/g, '""')}"`;
      const safeFootprint = `"${c.footprint.replace(/"/g, '""')}"`;
      const safeSupplier = `"${c.supplier.replace(/"/g, '""')}"`;

      return [
        c.designator,
        safeComponent,
        safeFootprint,
        qty.toString(),
        unitPriceVal,
        extendedPriceVal,
        safeSupplier,
      ].join(",");
    });

    const csvContent = [headers.join(","), ...rows].join("\r\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    const filename = `${currentProject.projectId}-bom-${activeTier.id}-${currency.toLowerCase()}.csv`;

    link.setAttribute("href", url);
    link.setAttribute("download", filename);
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [currentProject, filteredComponents, activeTier, currency, usdToInrRate]);

  if (!currentProject) {
    return null;
  }

  return (
    <div className="w-full">
      {/* Header section with project selector and currency/export tools */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="font-mono text-xs text-accent">BOM cost &amp; procurement</span>
            <span className="font-mono text-xs text-muted">/ unit economics</span>
          </div>
          <h2 className="font-display text-ink text-[length:var(--text-h2)] leading-tight">
            Bill of materials explorer
          </h2>
          <p className="text-muted text-xs font-mono mt-1">
            Audit hardware teardown lists, toggle production batch tiers, and calculate volume rollups.
          </p>
        </div>

        {/* Global Controls: Currency Toggle + CSV Export */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Currency Toggle */}
          <div
            role="group"
            aria-label="Currency conversion toggle"
            className="inline-flex items-center p-0.5 bg-surface border border-border rounded-[var(--radius-control)]"
          >
            <button
              type="button"
              onClick={() => setCurrency("INR")}
              aria-pressed={currency === "INR"}
              className={[
                "px-2.5 py-1 text-xs font-mono transition-all duration-[var(--dur-fast)] rounded-[var(--radius-control)] cursor-pointer",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                currency === "INR"
                  ? "bg-accent text-bg font-semibold"
                  : "text-muted hover:text-ink",
              ].join(" ")}
            >
              INR (₹)
            </button>
            <button
              type="button"
              onClick={() => setCurrency("USD")}
              aria-pressed={currency === "USD"}
              className={[
                "px-2.5 py-1 text-xs font-mono transition-all duration-[var(--dur-fast)] rounded-[var(--radius-control)] cursor-pointer",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                currency === "USD"
                  ? "bg-accent text-bg font-semibold"
                  : "text-muted hover:text-ink",
              ].join(" ")}
            >
              USD ($)
            </button>
          </div>

          {/* CSV Export Button */}
          <button
            type="button"
            onClick={handleExportCsv}
            className={[
              "inline-flex items-center gap-2 px-3 py-1.5 text-xs font-mono text-ink bg-surface border border-border",
              "hover:border-accent hover:text-accent rounded-[var(--radius-control)] transition-all duration-[var(--dur-fast)] cursor-pointer",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
            ].join(" ")}
          >
            <svg
              className="w-3.5 h-3.5 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>Export BOM (.csv)</span>
          </button>
        </div>
      </div>

      {/* Project Selector Bar */}
      <div className="p-4 bg-surface border border-border rounded-[var(--radius-panel)] mb-6">
        <label
          htmlFor="project-bom-selector"
          className="block font-mono text-xs text-muted mb-2"
        >
          Select project teardown:
        </label>
        <div className="relative">
          <select
            id="project-bom-selector"
            value={selectedProjectId}
            onChange={(e) => {
              setSelectedProjectId(e.target.value);
              setSelectedCategory("All");
            }}
            className={[
              "w-full appearance-none bg-bg border border-border text-ink font-mono text-xs md:text-sm py-2.5 pl-3 pr-10",
              "rounded-[var(--radius-control)] cursor-pointer transition-colors duration-[var(--dur-fast)]",
              "hover:border-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
            ].join(" ")}
          >
            {ALL_PROJECTS.map((proj) => (
              <option key={proj.projectId} value={proj.projectId} className="bg-surface text-ink">
                {proj.projectTitle} ({proj.components.length} components)
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-3 text-muted">
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <polyline points="6 9 12 15 18 9" />
            </svg>
          </div>
        </div>
      </div>

      {/* Production Batch Tier Selector */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono text-xs text-ink font-medium">
            Production batch tier:
          </span>
          <span className="font-mono text-xs text-muted" title="Daily market exchange rate">
            Rate: 1 USD = {usdToInrRate.toFixed(2)} INR {isRateLive ? "(Live Market)" : ""}
          </span>
        </div>
        <div
          role="group"
          aria-label="Production batch tier selector"
          className="grid grid-cols-1 sm:grid-cols-3 gap-3"
        >
          {BATCH_TIERS.map((tier) => {
            const isSelected = tier.id === selectedTierId;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => setSelectedTierId(tier.id)}
                aria-pressed={isSelected}
                className={[
                  "text-left p-3.5 rounded-[var(--radius-control)] border transition-all duration-[var(--dur-fast)] cursor-pointer",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent flex flex-col justify-between",
                  isSelected
                    ? "bg-surface border-accent text-ink"
                    : "bg-surface/50 border-border text-muted hover:border-muted hover:text-ink",
                ].join(" ")}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs text-accent font-medium">
                      {tier.label}
                    </span>
                    {isSelected && (
                      <span className="w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
                    )}
                  </div>
                  <span className="text-xs font-mono text-muted block">
                    {tier.sublabel}
                  </span>
                </div>
                <div className="mt-3 pt-2 border-t border-border/60 flex items-center justify-between text-xs font-mono">
                  <span className="text-muted">Batch multiplier</span>
                  <span className="text-ink font-semibold">{tier.multiplier}x</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Real-time Rollups & Metrics Bar */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-4 bg-surface border border-border rounded-[var(--radius-panel)] mb-6">
        <div>
          <span className="block font-mono text-xs text-muted mb-1">
            Total batch cost
          </span>
          <span className="font-mono text-base md:text-lg text-ink font-bold">
            {formatPrice(rollups.totalBatchCost)}
          </span>
        </div>
        <div>
          <span className="block font-mono text-xs text-muted mb-1">
            Per-unit cost
          </span>
          <span className="font-mono text-base md:text-lg text-accent font-bold">
            {formatPrice(rollups.discountedUnitCost)}
          </span>
        </div>
        <div>
          <span className="block font-mono text-xs text-muted mb-1">
            Volume savings
          </span>
          <span className="font-mono text-base md:text-lg text-ink">
            {activeTier.discountRate > 0 ? (
              <span className="text-accent">
                {(activeTier.discountRate * 100).toFixed(0)}% (
                {formatPrice(rollups.totalSavings)})
              </span>
            ) : (
              <span className="text-muted">Baseline (0%)</span>
            )}
          </span>
        </div>
        <div>
          <span className="block font-mono text-xs text-muted mb-1">
            Total batch parts
          </span>
          <span className="font-mono text-base md:text-lg text-ink">
            {rollups.totalPartsInBatch}{" "}
            <span className="text-xs text-muted font-normal">
              ({currentProject.components.reduce((sum, c) => sum + c.quantity, 0)}/unit)
            </span>
          </span>
        </div>
      </div>

      {/* BOM Category Filter Pills */}
      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono text-xs text-muted">
            Filter by subsystem category:
          </span>
          <span className="font-mono text-xs text-muted" aria-live="polite">
            Showing {filteredComponents.length} of {currentProject.components.length} components
          </span>
        </div>
        <div
          role="group"
          aria-label="BOM category filters"
          className="flex flex-wrap gap-2"
        >
          {categoryOptions.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                aria-pressed={isSelected}
                className={[
                  "px-3 py-1 text-xs font-mono rounded-[var(--radius-control)] border transition-all duration-[var(--dur-fast)] cursor-pointer",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                  isSelected
                    ? "bg-accent text-bg border-accent font-semibold"
                    : "bg-surface border-border text-muted hover:border-muted hover:text-ink",
                ].join(" ")}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Component Table */}
      <div
        tabIndex={0}
        role="region"
        aria-label="Bill of materials table"
        className="overflow-x-auto w-full max-w-full rounded-[var(--radius-panel)] border border-border bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <table className="w-full text-xs font-mono border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-border bg-bg/60 text-muted">
              <th scope="col" className="text-left font-normal py-3 px-3">
                Designator
              </th>
              <th scope="col" className="text-left font-normal py-3 px-3">
                Component Name
              </th>
              <th scope="col" className="text-left font-normal py-3 px-3">
                Footprint
              </th>
              <th scope="col" className="text-right font-normal py-3 px-3">
                Quantity
              </th>
              <th scope="col" className="text-right font-normal py-3 px-3">
                Unit Cost
              </th>
              <th scope="col" className="text-right font-normal py-3 px-3">
                Extended Cost
              </th>
              <th scope="col" className="text-left font-normal py-3 px-3">
                Supplier
              </th>
              <th scope="col" className="text-left font-normal py-3 px-3">
                Stock Status
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredComponents.length > 0 ? (
              filteredComponents.map((component, idx) => {
                const totalQty = component.quantity * activeTier.multiplier;
                const discountedUnitPriceInr =
                  component.unitPriceInr * (1 - activeTier.discountRate);
                const extendedPriceInr = totalQty * discountedUnitPriceInr;

                return (
                  <tr
                    key={`${component.designator}-${idx}`}
                    className="border-b border-border/70 hover:bg-bg/40 transition-colors duration-[var(--dur-fast)]"
                  >
                    {/* Designator */}
                    <td className="py-2.5 px-3 text-accent font-bold">
                      {component.designator}
                    </td>

                    {/* Component Name & Category Subtitle */}
                    <td className="py-2.5 px-3">
                      <div className="text-ink font-medium">{component.name}</div>
                      <div className="text-[10px] text-muted">{component.category}</div>
                    </td>

                    {/* Footprint */}
                    <td className="py-2.5 px-3 text-muted">
                      {component.footprint}
                    </td>

                    {/* Quantity */}
                    <td className="py-2.5 px-3 text-right text-ink">
                      <span>{totalQty}</span>
                      {activeTier.multiplier > 1 && (
                        <span className="text-[10px] text-muted ml-1 block">
                          ({component.quantity}/unit)
                        </span>
                      )}
                    </td>

                    {/* Unit Cost */}
                    <td className="py-2.5 px-3 text-right text-ink">
                      <div>{formatPrice(discountedUnitPriceInr)}</div>
                      {activeTier.discountRate > 0 && (
                        <div className="text-[10px] text-muted line-through">
                          {formatPrice(component.unitPriceInr)}
                        </div>
                      )}
                    </td>

                    {/* Extended Cost */}
                    <td className="py-2.5 px-3 text-right text-accent font-semibold">
                      {formatPrice(extendedPriceInr)}
                    </td>

                    {/* Supplier */}
                    <td className="py-2.5 px-3 text-muted">
                      {component.supplier}
                    </td>

                    {/* Stock Status & Lead Time */}
                    <td className="py-2.5 px-3">
                      <div className="flex flex-col gap-0.5">
                        {component.inStock ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[var(--radius-control)] text-[10px] bg-accent/15 text-[var(--accent-dark)] font-medium border border-accent/30 w-fit">
                            <span className="w-1.5 h-1.5 rounded-full bg-accent" aria-hidden="true" />
                            In Stock
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[var(--radius-control)] text-[10px] bg-border/40 text-muted border border-border w-fit">
                            <span className="w-1.5 h-1.5 rounded-full bg-muted" aria-hidden="true" />
                            Backorder
                          </span>
                        )}
                        <span className="text-[10px] text-muted">
                          {component.leadTimeDays}d lead time
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={8} className="py-8 text-center text-muted">
                  No components found matching the selected category.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Estimator footnote */}
      <div className="mt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] font-mono text-muted">
        <div>
          Volume economics: 1x (0% discount), 10x (12% volume discount), 100x (25% volume discount).
        </div>
        <div>
          Calculated from verified vendor pricing (Robu, Mouser, LCSC, JLCPCB).
        </div>
      </div>
    </div>
  );
}
