"use client";

import { useMemo, useState } from "react";
import { suggestPricing, type MaterialCondition } from "@/lib/pricing";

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

  const condition = controlledCondition ?? internalCondition;

  function handleConditionChange(next: MaterialCondition) {
    setInternalCondition(next);
    if (next !== "fair") setClearanceMode(false);
    onConditionChange?.(next);
  }

  const suggestion = useMemo(
    () =>
      suggestPricing({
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

  return (
    <>
      <select
        name="condition"
        value={condition}
        onChange={(e) => handleConditionChange(e.target.value as MaterialCondition)}
        className="field"
      >
        <option value="new">New · Grade A (70%)</option>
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
        className={`col-span-2 space-y-2 rounded-2xl border p-4 text-sm ${
          suggestion.pricingType === "negative_subsidy"
            ? "border-amber-300 bg-amber-50/90 text-amber-950"
            : "border-sage/50 bg-sage/20 text-forest"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide opacity-75">
              Smart Pricing Engine · {suggestion.gradeLabel}
            </p>
            <p className="mt-0.5 text-lg font-extrabold">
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

        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-semibold">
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
      </div>
    </>
  );
}
