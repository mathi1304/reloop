"use client";

import { useMemo, useState } from "react";
import { Clock, ShieldAlert } from "lucide-react";
import {
  simulateTimeDecay,
  suggestPricing,
  type MaterialCondition,
} from "@/lib/pricing";

interface PriceHintProps {
  category?: string;
  quantity?: number;
  unit?: string;
  title?: string;
  condition?: MaterialCondition;
  onConditionChange?: (next: MaterialCondition) => void;
  onApplySuggestedPrice?: (unitPrice: number) => void;
}

export default function PriceHint({
  category = "Tiles",
  quantity = 10,
  unit = "pieces",
  title = "",
  condition: controlledCondition,
  onConditionChange,
  onApplySuggestedPrice,
}: PriceHintProps) {
  const [internalCondition, setInternalCondition] = useState<MaterialCondition>("new");
  const [original, setOriginal] = useState("");
  const [clearanceMode, setClearanceMode] = useState(false);
  const [showDecaySim, setShowDecaySim] = useState(false);
  const [elapsedHours, setElapsedHours] = useState(0);

  const condition = controlledCondition ?? internalCondition;

  function handleConditionChange(next: MaterialCondition) {
    setInternalCondition(next);
    if (next !== "fair") setClearanceMode(false);
    onConditionChange?.(next);
  }

  const pricingInput = useMemo(
    () => ({
      category,
      condition,
      quantity: Math.max(1, Number(quantity) || 1),
      unit,
      title,
      originalUnitPrice: Number(original) > 0 ? Number(original) : undefined,
      subsidizedClearance: clearanceMode,
    }),
    [category, condition, quantity, unit, title, original, clearanceMode]
  );

  const suggestion = useMemo(() => suggestPricing(pricingInput), [pricingInput]);
  const decay = useMemo(
    () => simulateTimeDecay(pricingInput, elapsedHours, 24),
    [pricingInput, elapsedHours]
  );

  return (
    <>
      <select
        name="condition"
        value={condition}
        onChange={(e) => handleConditionChange(e.target.value as MaterialCondition)}
        className="field"
      >
        <option value="new">New · Grade A (70% · 25% Floor)</option>
        <option value="good">Good · Grade B (50%)</option>
        <option value="fair">Fair · Grade C (30% / Clearance)</option>
      </select>

      <input
        type="number"
        min="0"
        value={original}
        onChange={(e) => setOriginal(e.target.value)}
        placeholder="Original retail ₹/unit (optional)"
        className="field"
      />

      {condition === "fair" && (
        <label className="col-span-2 flex cursor-pointer items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-950">
          <input
            type="checkbox"
            checked={clearanceMode}
            onChange={(e) => setClearanceMode(e.target.checked)}
            className="h-4 w-4 accent-forest"
          />
          <span>
            Enable <b>Grade C Subsidized Clearance (Negative Pricing)</b> — offer haulage subsidy
            instead of paying ₹2,000 landfill dumping
          </span>
        </label>
      )}

      <div
        className={`col-span-2 space-y-2.5 rounded-2xl border p-4 text-sm ${
          suggestion.pricingType === "negative_subsidy"
            ? "border-amber-300 bg-amber-50/90 text-amber-950"
            : "border-sage/50 bg-sage/20 text-forest"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="text-xs font-bold uppercase tracking-wide opacity-75">
                Smart Pricing · {suggestion.gradeLabel}
              </p>
              <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-extrabold text-forest">
                {suggestion.materialClass === "FINISH"
                  ? "FINISH (No cross-site mix)"
                  : "FUNGIBLE BULK (Pool-ready)"}
              </span>
            </div>
            <p className="mt-1 text-lg font-extrabold">
              {suggestion.pricingType === "negative_subsidy"
                ? `₹0 listing + ₹${Math.abs(suggestion.clearanceSubsidyInr)} clearance subsidy (${suggestion.clearanceSubsidyInr} ₹)`
                : `Suggested: ₹${suggestion.suggestedUnitPrice} / ${unit}`}
            </p>
          </div>

          {onApplySuggestedPrice && (
            <button
              type="button"
              onClick={() => onApplySuggestedPrice(suggestion.suggestedUnitPrice)}
              className="rounded-full bg-forest px-3.5 py-1.5 text-xs font-bold text-cream hover:opacity-90"
            >
              Use ₹{suggestion.suggestedUnitPrice}
            </button>
          )}
        </div>

        <p className="text-xs opacity-85">{suggestion.explanation}</p>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold">
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <span>Est. weight: ~{suggestion.estimatedWeightKg} kg</span>
            <span>
              Net gain vs. dumping: ₹{suggestion.netSavingsVsDumpingInr.toLocaleString("en-IN")}
            </span>
            {suggestion.pricingType === "positive" && (
              <span>
                Fair band: ₹{suggestion.recommendedBand.min}–₹{suggestion.recommendedBand.max}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowDecaySim((v) => !v)}
            className="inline-flex items-center gap-1 rounded-full border border-forest/20 bg-white px-2.5 py-1 text-[11px] font-bold text-forest hover:border-forest"
          >
            <Clock size={12} />
            {showDecaySim ? "Hide" : "Simulate"} Time-Decay &amp; Firewall
          </button>
        </div>

        {/* Seller-only Time-Decay & Hard Channel Firewall Simulator */}
        {showDecaySim && (
          <div className="mt-2 space-y-2.5 rounded-2xl border border-forest/15 bg-white p-3.5 text-xs text-ink">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-forest">
                Seller-Only Time Passage Simulator (24h Clearance Window)
              </span>
              <span className="rounded-full bg-forest px-2.5 py-0.5 font-mono text-[11px] font-bold text-sage">
                {elapsedHours}h / 24h
              </span>
            </div>

            <input
              type="range"
              min={0}
              max={24}
              step={2}
              value={elapsedHours}
              onChange={(e) => setElapsedHours(Number(e.target.value))}
              className="w-full accent-forest"
            />

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <div className="rounded-xl bg-cream/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase text-ink/55">Live Price / Subsidy</p>
                <p className="mt-0.5 font-extrabold text-forest">
                  {decay.clearanceSubsidyInr < 0
                    ? `${decay.clearanceSubsidyInr} ₹ subsidy`
                    : `₹${decay.currentUnitPrice} / ${unit}`}
                </p>
              </div>
              <div className="rounded-xl bg-cream/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase text-ink/55">Buyer Visibility</p>
                <p
                  className={`mt-0.5 font-extrabold ${
                    decay.visibleToBuyerMarketplace ? "text-green-800" : "text-amber-800"
                  }`}
                >
                  {decay.visibleToBuyerMarketplace ? "Public Marketplace" : "Firewall: Hidden"}
                </p>
              </div>
              <div className="col-span-2 rounded-xl bg-cream/70 p-2.5 sm:col-span-1">
                <p className="text-[10px] font-semibold uppercase text-ink/55">Net vs. Dumping</p>
                <p className="mt-0.5 font-extrabold text-forest">
                  +₹{decay.netSavingsVsDumpingInr.toLocaleString("en-IN")}
                </p>
              </div>
            </div>

            <p className="flex items-start gap-1.5 rounded-xl bg-forest/5 p-2.5 text-[11px] text-ink/80">
              <ShieldAlert size={14} className="mt-0.5 shrink-0 text-forest" />
              <span>
                <b>{decay.channelLabel}:</b> {decay.antiWaitingNote}
              </span>
            </p>
          </div>
        )}
      </div>
    </>
  );
}
