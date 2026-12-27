import { computeSingleLotImpact } from "./impact";

export interface CsvTransactionRow {
  id: string;
  amount: number;
  status: string;
  created_at: string;
  materials: {
    title: string;
    category?: string | null;
    quantity: number;
    unit: string;
  } | null;
  estimated_weight_kg?: number | null;
}

export function sanitizeCsvCell(value: unknown): string {
  const text = String(value ?? "").replace(/^[=+\-@\t\r]/, "'$&");
  return `"${text.replace(/"/g, '""')}"`;
}

export function buildImpactReportCsv(rows: CsvTransactionRow[]): string {
  const header = [
    "Order ID",
    "Material",
    "Category",
    "Quantity",
    "Unit",
    "Amount (INR)",
    "Status",
    "Est. Weight Diverted (kg)",
    "Est. CO2e Saved (kg)",
    "Dumping Cost Saved (INR)",
    "Date",
  ].join(",");

  let totalAmount = 0;
  let totalWeightKg = 0;
  let totalCo2Kg = 0;
  let totalDumpingSaved = 0;

  const body = rows.map((t) => {
    const isCompleted = t.status === "completed";
    const impact = computeSingleLotImpact({
      category: t.materials?.category ?? "Other",
      quantity: Number(t.materials?.quantity ?? 0),
      unit: t.materials?.unit ?? "pieces",
      estimatedWeightKg: t.estimated_weight_kg,
    });

    const weight = isCompleted ? impact.weightKg : 0;
    const co2 = isCompleted ? impact.co2SavedKg : 0;
    const dumping = isCompleted ? impact.dumpingCostSavedInr : 0;

    totalAmount += Number(t.amount) || 0;
    totalWeightKg += weight;
    totalCo2Kg += co2;
    totalDumpingSaved += dumping;

    return [
      t.id,
      t.materials?.title ?? "",
      t.materials?.category ?? "Other",
      t.materials?.quantity ?? 0,
      t.materials?.unit ?? "",
      Number(t.amount) || 0,
      t.status,
      weight,
      co2,
      dumping,
      t.created_at,
    ]
      .map(sanitizeCsvCell)
      .join(",");
  });

  const totalsRow = [
    "TOTAL",
    `${rows.length} order(s)`,
    "",
    "",
    "",
    Math.round(totalAmount),
    "",
    Math.round(totalWeightKg * 10) / 10,
    Math.round(totalCo2Kg * 10) / 10,
    Math.round(totalDumpingSaved),
    "",
  ]
    .map(sanitizeCsvCell)
    .join(",");

  return [header, ...body, totalsRow].join("\n");
}
