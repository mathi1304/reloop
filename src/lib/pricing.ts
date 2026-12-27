export type MaterialCondition = "new" | "good" | "fair";
export type MaterialGrade = "A" | "B" | "C";
export type MaterialClass = "FINISH" | "FUNGIBLE_BULK";

export interface CategoryBenchmark {
  category: string;
  materialClass: MaterialClass;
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
    summary: "Unused site surplus priced at 70% of virgin retail (25% wholesale floor).",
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
    materialClass: "FINISH",
    virginPricePerUnit: 65,
    defaultUnit: "sq.ft",
    kgPerUnit: { "sq.ft": 2.2, pieces: 3.5, kg: 1, bags: 25 },
    co2KgPerKgMaterial: 0.74,
  },
  "Doors & Windows": {
    category: "Doors & Windows",
    materialClass: "FINISH",
    virginPricePerUnit: 4200,
    defaultUnit: "pieces",
    kgPerUnit: { pieces: 28, kg: 1, "sq.ft": 4, bags: 25 },
    co2KgPerKgMaterial: 1.15,
  },
  Steel: {
    category: "Steel",
    materialClass: "FUNGIBLE_BULK",
    virginPricePerUnit: 68,
    defaultUnit: "kg",
    kgPerUnit: { kg: 1, pieces: 12, bags: 50, "sq.ft": 5 },
    co2KgPerKgMaterial: 1.85,
  },
  "Bricks & Blocks": {
    category: "Bricks & Blocks",
    materialClass: "FUNGIBLE_BULK",
    virginPricePerUnit: 12,
    defaultUnit: "pieces",
    kgPerUnit: { pieces: 3.2, kg: 1, bags: 40, "sq.ft": 18 },
    co2KgPerKgMaterial: 0.24,
    rubbleEligible: true,
  },
  Wood: {
    category: "Wood",
    materialClass: "FUNGIBLE_BULK",
    virginPricePerUnit: 140,
    defaultUnit: "sq.ft",
    kgPerUnit: { "sq.ft": 3.0, pieces: 10, kg: 1, bags: 20 },
    co2KgPerKgMaterial: 0.45,
  },
  Sanitaryware: {
    category: "Sanitaryware",
    materialClass: "FINISH",
    virginPricePerUnit: 2600,
    defaultUnit: "pieces",
    kgPerUnit: { pieces: 16, kg: 1, bags: 25, "sq.ft": 4 },
    co2KgPerKgMaterial: 0.92,
  },
  Electrical: {
    category: "Electrical",
    materialClass: "FINISH",
    virginPricePerUnit: 320,
    defaultUnit: "pieces",
    kgPerUnit: { pieces: 0.6, kg: 1, bags: 15, "sq.ft": 1 },
    co2KgPerKgMaterial: 1.6,
  },
  Other: {
    category: "Other",
    materialClass: "FUNGIBLE_BULK",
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
  materialClass: MaterialClass;
  pricingType: "positive" | "negative_subsidy";
  virginBenchmarkUnitPrice: number;
  suggestedUnitPrice: number;
  wholesaleFloorUnitPrice: number;
  recommendedBand: { min: number; max: number };
  totalLotValue: number;
  clearanceSubsidyInr: number; // negative number (e.g., -500 to -1000) when negative_subsidy
  estimatedWeightKg: number;
  netSavingsVsDumpingInr: number;
  buyerSavingsVsVirginInr: number;
  explanation: string;
}

export type DistributionChannel =
  | "TIER1_BUYER_MARKETPLACE"
  | "TIER2_DISCOUNT_OR_BUNDLE"
  | "TIER3_VERIFIED_MICRO_HUB"
  | "TIER3_VERIFIED_RECYCLER";

export interface TimeDecaySimulation {
  elapsedHours: number;
  deadlineHours: number;
  progressPct: number;
  grade: MaterialGrade;
  materialClass: MaterialClass;
  currentUnitPrice: number;
  currentTotalValueInr: number;
  clearanceSubsidyInr: number;
  channel: DistributionChannel;
  channelLabel: string;
  visibleToBuyerMarketplace: boolean;
  netSavingsVsDumpingInr: number;
  antiWaitingNote: string;
}

const RUBBLE_KEYWORDS = /\b(rubble|debris|broken|crushed|demolition|scrap|waste|mixed|malba)\b/i;

export function getMaterialClass(category: string): MaterialClass {
  return (CATEGORY_BENCHMARKS[category] ?? CATEGORY_BENCHMARKS.Other).materialClass;
}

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

  // Grade A keeps a hard 25% wholesale floor (never drops free/negative)
  const wholesaleFloorUnitPrice =
    input.condition === "new" ? Math.max(1, Math.round(virginPrice * 0.25)) : 0;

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
      materialClass: bench.materialClass,
      pricingType: "negative_subsidy",
      virginBenchmarkUnitPrice: virginPrice,
      suggestedUnitPrice: 0,
      wholesaleFloorUnitPrice: 0,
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
    materialClass: bench.materialClass,
    pricingType: "positive",
    virginBenchmarkUnitPrice: virginPrice,
    suggestedUnitPrice,
    wholesaleFloorUnitPrice,
    recommendedBand: { min: minBand, max: maxBand },
    totalLotValue,
    clearanceSubsidyInr: 0,
    estimatedWeightKg,
    netSavingsVsDumpingInr,
    buyerSavingsVsVirginInr,
    explanation: `${conditionMeta.label}: ₹${suggestedUnitPrice}/${unit} (${Math.round(conditionMeta.multiplier * 100)}% of ₹${virginPrice} virgin benchmark). Buyers save ₹${buyerSavingsVsVirginInr.toLocaleString("en-IN")}.`,
  };
}

/**
 * Seller-only asymmetric time-decay & hard channel firewall simulator.
 * Buyers never see countdown timers or future prices; once a Grade C lot enters
 * negative pricing, it vanishes from the Buyer Marketplace and routes exclusively
 * to Verified Milk-Run Drivers & Pollachi Road C&D Recyclers.
 */
export function simulateTimeDecay(
  input: PricingInput,
  elapsedHours: number,
  deadlineHours = 24
): TimeDecaySimulation {
  const base = suggestPricing(input);
  const safeDeadline = Math.max(6, deadlineHours);
  const clampedElapsed = Math.max(0, Math.min(safeDeadline, elapsedHours));
  const progress = clampedElapsed / safeDeadline;
  const progressPct = Math.round(progress * 100);
  const qty = Math.max(1, Number(input.quantity) || 1);

  // Grade A: Never goes free/negative; decays down to >=25% wholesale floor, then Micro-Hub sweep
  if (input.condition === "new") {
    const start = base.suggestedUnitPrice;
    const floor = Math.max(1, base.wholesaleFloorUnitPrice);
    const currentUnitPrice = Math.max(floor, Math.round(start - (start - floor) * progress));
    const currentTotalValueInr = currentUnitPrice * qty;
    const atMicroHub = progress >= 0.85;

    return {
      elapsedHours: clampedElapsed,
      deadlineHours: safeDeadline,
      progressPct,
      grade: "A",
      materialClass: base.materialClass,
      currentUnitPrice,
      currentTotalValueInr,
      clearanceSubsidyInr: 0,
      channel: atMicroHub
        ? "TIER3_VERIFIED_MICRO_HUB"
        : progress >= 0.4
          ? "TIER2_DISCOUNT_OR_BUNDLE"
          : "TIER1_BUYER_MARKETPLACE",
      channelLabel: atMicroHub
        ? "Tier 3 · Verified Micro-Hub Wholesale Sweep"
        : progress >= 0.4
          ? "Tier 2 · Hyper-Local Price Step-Down"
          : "Tier 1 · Direct Site-to-Site Buyers",
      visibleToBuyerMarketplace: !atMicroHub,
      netSavingsVsDumpingInr: currentTotalValueInr + LANDFILL_DUMPING_COST_INR,
      antiWaitingNote: atMicroHub
        ? "Protected by 25% wholesale floor — swept to Verified Micro-Hub instead of going free."
        : "Buyers only see live price + local competition, never your hidden floor or timer.",
    };
  }

  // Grade B: Decays from 50% benchmark down to ₹0 Free Pickup near deadline
  if (input.condition === "good") {
    const start = base.suggestedUnitPrice;
    const currentUnitPrice = progress >= 0.9 ? 0 : Math.max(0, Math.round(start * (1 - progress * 0.95)));
    const currentTotalValueInr = currentUnitPrice * qty;
    const isFreePickup = currentUnitPrice === 0;

    return {
      elapsedHours: clampedElapsed,
      deadlineHours: safeDeadline,
      progressPct,
      grade: "B",
      materialClass: base.materialClass,
      currentUnitPrice,
      currentTotalValueInr,
      clearanceSubsidyInr: 0,
      channel: isFreePickup
        ? "TIER2_DISCOUNT_OR_BUNDLE"
        : progress >= 0.35
          ? "TIER2_DISCOUNT_OR_BUNDLE"
          : "TIER1_BUYER_MARKETPLACE",
      channelLabel: isFreePickup
        ? "Tier 2 · ₹0 Free Local Pickup (Urgent Clearance)"
        : progress >= 0.35
          ? "Tier 2 · Discounted Salvage / Bulk Bundle"
          : "Tier 1 · Direct Site-to-Site Buyers",
      visibleToBuyerMarketplace: true,
      netSavingsVsDumpingInr: currentTotalValueInr + LANDFILL_DUMPING_COST_INR,
      antiWaitingNote: isFreePickup
        ? "Free pickup unlocked for verified local contractors — still saves ₹2,000 vs. dumping."
        : "Hidden decay keeps early buyers competing via 1-tap reservation.",
    };
  }

  // Grade C: Crosses Hard Channel Firewall into Negative Pricing (-₹500 to -₹1,000)
  const startsNegative = base.pricingType === "negative_subsidy";
  const crossedFirewall = startsNegative || progress >= 0.55;

  if (crossedFirewall) {
    const baseSubsidy = startsNegative ? Math.abs(base.clearanceSubsidyInr) : 500;
    const escalated = Math.min(1000, Math.round((baseSubsidy + progress * 300) / 50) * 50);
    const clearanceSubsidyInr = -Math.max(500, escalated);
    const netSavingsVsDumpingInr = LANDFILL_DUMPING_COST_INR + clearanceSubsidyInr;

    return {
      elapsedHours: clampedElapsed,
      deadlineHours: safeDeadline,
      progressPct,
      grade: "C",
      materialClass: base.materialClass,
      currentUnitPrice: 0,
      currentTotalValueInr: clearanceSubsidyInr,
      clearanceSubsidyInr,
      channel: "TIER3_VERIFIED_RECYCLER",
      channelLabel: "Tier 3 · Hard Channel Firewall → Verified Milk-Run & Pollachi Rd C&D Plant",
      visibleToBuyerMarketplace: false,
      netSavingsVsDumpingInr,
      antiWaitingNote: `Vanished from public Buyer Marketplace! Only Verified Milk-Run drivers & recyclers can claim ${clearanceSubsidyInr} ₹ subsidy (you still save ₹${netSavingsVsDumpingInr.toLocaleString("en-IN")} vs. dumping).`,
    };
  }

  const currentUnitPrice = Math.max(0, Math.round(base.suggestedUnitPrice * (1 - progress * 1.4)));
  const currentTotalValueInr = currentUnitPrice * qty;

  return {
    elapsedHours: clampedElapsed,
    deadlineHours: safeDeadline,
    progressPct,
    grade: "C",
    materialClass: base.materialClass,
    currentUnitPrice,
    currentTotalValueInr,
    clearanceSubsidyInr: 0,
    channel: "TIER1_BUYER_MARKETPLACE",
    channelLabel: "Tier 1 · Low-Cost Salvage Buyers",
    visibleToBuyerMarketplace: true,
    netSavingsVsDumpingInr: currentTotalValueInr + LANDFILL_DUMPING_COST_INR,
    antiWaitingNote:
      "If unclaimed past 55% of deadline, lot exits Buyer Marketplace into Verified Milk-Run clearance.",
  };
}
