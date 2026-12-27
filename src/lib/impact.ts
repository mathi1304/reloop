import {
  CATEGORY_BENCHMARKS,
  estimateWeightKg,
  LANDFILL_DUMPING_COST_INR,
} from "./pricing";

export interface ImpactRecordInput {
  quantity: number;
  unit: string;
  category?: string | null;
  estimatedWeightKg?: number | null;
  amountInr?: number | null;
}

export interface ImpactMetrics {
  handoversCount: number;
  totalUnits: number;
  totalWeightKg: number;
  totalCo2SavedKg: number;
  dumpingCostSavedInr: number;
  recoveredValueInr: number;
  landfillVolumeSavedM3: number;
  byCategory: Array<{ category: string; weightKg: number; co2SavedKg: number; count: number }>;
}

export function computeSingleLotImpact(input: ImpactRecordInput): {
  weightKg: number;
  co2SavedKg: number;
  dumpingCostSavedInr: number;
  landfillVolumeM3: number;
} {
  const category = input.category || "Other";
  const bench = CATEGORY_BENCHMARKS[category] ?? CATEGORY_BENCHMARKS.Other;
  const weightKg =
    input.estimatedWeightKg && Number(input.estimatedWeightKg) > 0
      ? Number(input.estimatedWeightKg)
      : estimateWeightKg(category, Number(input.quantity) || 0, input.unit || "pieces");

  const co2SavedKg = Math.round(weightKg * bench.co2KgPerKgMaterial * 10) / 10;
  // ~1,400 kg/m³ average density for mixed C&D materials
  const landfillVolumeM3 = Math.round((weightKg / 1400) * 100) / 100;

  return {
    weightKg: Math.round(weightKg * 10) / 10,
    co2SavedKg,
    dumpingCostSavedInr: LANDFILL_DUMPING_COST_INR,
    landfillVolumeM3,
  };
}

export function aggregateImpact(records: ImpactRecordInput[]): ImpactMetrics {
  let totalUnits = 0;
  let totalWeightKg = 0;
  let totalCo2SavedKg = 0;
  let recoveredValueInr = 0;
  const catMap = new Map<string, { weightKg: number; co2SavedKg: number; count: number }>();

  for (const r of records) {
    const category = r.category || "Other";
    const single = computeSingleLotImpact(r);
    totalUnits += Math.max(0, Number(r.quantity) || 0);
    totalWeightKg += single.weightKg;
    totalCo2SavedKg += single.co2SavedKg;
    recoveredValueInr += Math.max(0, Number(r.amountInr) || 0);

    const prev = catMap.get(category) ?? { weightKg: 0, co2SavedKg: 0, count: 0 };
    catMap.set(category, {
      weightKg: Math.round((prev.weightKg + single.weightKg) * 10) / 10,
      co2SavedKg: Math.round((prev.co2SavedKg + single.co2SavedKg) * 10) / 10,
      count: prev.count + 1,
    });
  }

  const byCategory = Array.from(catMap.entries())
    .map(([category, vals]) => ({ category, ...vals }))
    .sort((a, b) => b.weightKg - a.weightKg);

  return {
    handoversCount: records.length,
    totalUnits: Math.round(totalUnits),
    totalWeightKg: Math.round(totalWeightKg * 10) / 10,
    totalCo2SavedKg: Math.round(totalCo2SavedKg * 10) / 10,
    dumpingCostSavedInr: records.length * LANDFILL_DUMPING_COST_INR,
    recoveredValueInr: Math.round(recoveredValueInr),
    landfillVolumeSavedM3: Math.round((totalWeightKg / 1400) * 100) / 100,
    byCategory,
  };
}

export function formatBatchCode(transactionId: string, reference?: string | null): string {
  if (reference && reference.trim().length > 0) {
    return reference.trim().toUpperCase();
  }
  const compact = transactionId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase();
  return `RLP-CBE-${compact || "0001"}`;
}
