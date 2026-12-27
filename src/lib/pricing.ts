export type MaterialCondition = "new" | "good" | "fair";
export type MaterialGrade = "A" | "B" | "C";

export interface CategoryBenchmark {
  category: string;
  virginPricePerUnit: number;
  defaultUnit: string;
  kgPerUnit: Record<string, number>;
  co2KgPerKgMaterial: number;
  rubbleEligible?: boolean;
}

export const LANDFILL_DUMPING_COST_INR = 2000;

export const CONDITION_TO_GRADE: Record<
  MaterialCondition,
  { grade: MaterialGrade; label: string; multiplier: number; summary: string }
> = {
  new: {
    grade: "A",
    label: "Grade A · Surplus / Unused",
    multiplier: 0.7,
    summary: "Unused site surplus priced at 70% of virgin retail.",
  },
  good: {
    grade: "B",
    label: "Grade B · Salvaged / Good",
    multiplier: 0.5,
    summary: "Cleanly salvaged material priced at 50% of virgin retail.",
  },
  fair: {
    grade: "C",
    label: "Grade C · Rough / Clearance",
    multiplier: 0.3,
    summary: "Worn material or C&D rubble eligible for subsidized clearance.",
  },
};

export const CATEGORY_BENCHMARKS: Record<string, CategoryBenchmark> = {
  Tiles: {
    category: "Tiles",
    virginPricePerUnit: 65,
    defaultUnit: "sq.ft",
    kgPerUnit: { "sq.ft": 2.2, pieces: 3.5, kg: 1, bags: 25 },
    co2KgPerKgMaterial: 0.74,
  },
  "Doors & Windows": {
    category: "Doors & Windows",
    virginPricePerUnit: 4200,
    defaultUnit: "pieces",
    kgPerUnit: { pieces: 28, kg: 1, "sq.ft": 4, bags: 25 },
    co2KgPerKgMaterial: 1.15,
  },
  Steel: {
    category: "Steel",
    virginPricePerUnit: 68,
    defaultUnit: "kg",
    kgPerUnit: { kg: 1, pieces: 12, bags: 50, "sq.ft": 5 },
    co2KgPerKgMaterial: 1.85,
  },
  "Bricks & Blocks": {
    category: "Bricks & Blocks",
    virginPricePerUnit: 12,
    defaultUnit: "pieces",
    kgPerUnit: { pieces: 3.2, kg: 1, bags: 40, "sq.ft": 18 },
    co2KgPerKgMaterial: 0.24,
    rubbleEligible: true,
  },
  Wood: {
    category: "Wood",
    virginPricePerUnit: 140,
    defaultUnit: "sq.ft",
    kgPerUnit: { "sq.ft": 3.0, pieces: 10, kg: 1, bags: 20 },
    co2KgPerKgMaterial: 0.45,
  },
  Sanitaryware: {
    category: "Sanitaryware",
    virginPricePerUnit: 2600,
    defaultUnit: "pieces",
    kgPerUnit: { pieces: 16, kg: 1, bags: 25, "sq.ft": 4 },
    co2KgPerKgMaterial: 0.92,
  },
  Electrical: {
    category: "Electrical",
    virginPricePerUnit: 320,
    defaultUnit: "pieces",
    kgPerUnit: { pieces: 0.6, kg: 1, bags: 15, "sq.ft": 1 },
    co2KgPerKgMaterial: 1.6,
  },
  Other: {
    category: "Other",
    virginPricePerUnit: 45,
    defaultUnit: "bags",
    kgPerUnit: { bags: 50, kg: 1, pieces: 4, "sq.ft": 2.5 },
    co2KgPerKgMaterial: 0.35,
    rubbleEligible: true,
  },
};

export interface PricingInput {
  category: string;
  condition: MaterialCondition;
  quantity: number;
  unit?: string;
  originalUnitPrice?: number;
  title?: string;
  subsidizedClearance?: boolean;
}

export interface PricingSuggestion {
  grade: MaterialGrade;
  gradeLabel: string;
  pricingType: "positive" | "negative_subsidy";
  virginBenchmarkUnitPrice: number;
  suggestedUnitPrice: number;
  recommendedBand: { min: number; max: number };
  totalLotValue: number;
  clearanceSubsidyInr: number; // negative number (e.g., -500 to -1000) when negative_subsidy
  estimatedWeightKg: number;
  netSavingsVsDumpingInr: number;
  buyerSavingsVsVirginInr: number;
  explanation: string;
}

const RUBBLE_KEYWORDS = /\b(rubble|debris|broken|crushed|demolition|scrap|waste|mixed|malba)\b/i;

export function estimateWeightKg(
  category: string,
  quantity: number,
  unit = "pieces"
): number {
  const safeQty = Math.max(0, Number(quantity) || 0);
  const bench = CATEGORY_BENCHMARKS[category] ?? CATEGORY_BENCHMARKS.Other;
  const normalizedUnit = unit.trim().toLowerCase();
  const kgFactor =
    bench.kgPerUnit[normalizedUnit] ??
    bench.kgPerUnit[unit] ??
    (normalizedUnit === "kg" ? 1 : normalizedUnit === "bags" ? 50 : 2);
  return Math.round(safeQty * kgFactor * 10) / 10;
}

export function suggestPricing(input: PricingInput): PricingSuggestion {
  const bench = CATEGORY_BENCHMARKS[input.category] ?? CATEGORY_BENCHMARKS.Other;
  const conditionMeta = CONDITION_TO_GRADE[input.condition] ?? CONDITION_TO_GRADE.good;
  const qty = Math.max(1, Number(input.quantity) || 1);
  const unit = input.unit || bench.defaultUnit;
  const estimatedWeightKg = estimateWeightKg(input.category, qty, unit);

  const virginPrice =
    input.originalUnitPrice && input.originalUnitPrice > 0
      ? input.originalUnitPrice
      : bench.virginPricePerUnit;

  const looksLikeRubble =
    Boolean(input.subsidizedClearance) ||
    (input.condition === "fair" &&
      (RUBBLE_KEYWORDS.test(input.title ?? "") ||
        (Boolean(bench.rubbleEligible) && estimatedWeightKg >= 400)));

  if (looksLikeRubble) {
    // Subsidized clearance between -₹500 and -₹1,000 scaled by estimated weight
    const rawSubsidy = 500 + Math.min(500, Math.round((estimatedWeightKg / 1500) * 500));
    const roundedSubsidy = Math.round(rawSubsidy / 50) * 50;
    const clearanceSubsidyInr = -Math.min(1000, Math.max(500, roundedSubsidy));
    const netSavingsVsDumpingInr = LANDFILL_DUMPING_COST_INR + clearanceSubsidyInr;

    return {
      grade: "C",
      gradeLabel: "Grade C · Subsidized Clearance",
      pricingType: "negative_subsidy",
      virginBenchmarkUnitPrice: virginPrice,
      suggestedUnitPrice: 0,
      recommendedBand: { min: 0, max: 0 },
      totalLotValue: clearanceSubsidyInr,
      clearanceSubsidyInr,
      estimatedWeightKg,
      netSavingsVsDumpingInr,
      buyerSavingsVsVirginInr: Math.round(virginPrice * qty),
      explanation: `List at ₹0 with a ₹${Math.abs(clearanceSubsidyInr)} haulage subsidy (${clearanceSubsidyInr} ₹) to save ₹${netSavingsVsDumpingInr.toLocaleString("en-IN")} vs. ₹${LANDFILL_DUMPING_COST_INR.toLocaleString("en-IN")} landfill dumping.`,
    };
  }

  const suggestedUnitPrice = Math.max(1, Math.round(virginPrice * conditionMeta.multiplier));
  const minBand = Math.max(1, Math.round(suggestedUnitPrice * 0.85));
  const maxBand = Math.max(minBand, Math.round(suggestedUnitPrice * 1.15));
  const totalLotValue = Math.round(suggestedUnitPrice * qty);
  const buyerSavingsVsVirginInr = Math.max(0, Math.round((virginPrice - suggestedUnitPrice) * qty));
  const netSavingsVsDumpingInr = totalLotValue + LANDFILL_DUMPING_COST_INR;

  return {
    grade: conditionMeta.grade,
    gradeLabel: conditionMeta.label,
    pricingType: "positive",
    virginBenchmarkUnitPrice: virginPrice,
    suggestedUnitPrice,
    recommendedBand: { min: minBand, max: maxBand },
    totalLotValue,
    clearanceSubsidyInr: 0,
    estimatedWeightKg,
    netSavingsVsDumpingInr,
    buyerSavingsVsVirginInr,
    explanation: `${conditionMeta.label}: ₹${suggestedUnitPrice}/${unit} (${Math.round(conditionMeta.multiplier * 100)}% of ₹${virginPrice} virgin benchmark). Buyers save ₹${buyerSavingsVsVirginInr.toLocaleString("en-IN")}.`,
  };
}
