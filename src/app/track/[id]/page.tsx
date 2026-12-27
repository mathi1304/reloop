import { createHash } from "node:crypto";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, FileCheck2, Fingerprint, Leaf, MapPin, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { computeSingleLotImpact, formatBatchCode } from "@/lib/impact";
import { getMaterialClass } from "@/lib/pricing";

export const dynamic = "force-dynamic";

type AuditTx = {
  id: string;
  amount: number;
  status: string;
  created_at: string;
  materials: {
    title: string;
    category: string;
    quantity: number;
    unit: string;
    location: string;
  } | null;
  handovers: { reference: string; verified_at: string | null } | null;
  impact_records:
    | { created_at: string; estimated_weight_kg: number | null }
    | Array<{ created_at: string; estimated_weight_kg: number | null }>
    | null;
};

const DEMO_AUDIT: AuditTx = {
  id: "demo-sample",
  amount: 6300,
  status: "completed",
  created_at: "2026-12-27T04:15:00.000Z",
  materials: {
    title: "Unused Vitrified Floor Tiles (600x600mm)",
    category: "Tiles",
    quantity: 140,
    unit: "sq.ft",
    location: "RS Puram",
  },
  handovers: {
    reference: "RL-CBE9042A",
    verified_at: "2026-12-27T06:40:00.000Z",
  },
  impact_records: {
    created_at: "2026-12-27T06:40:00.000Z",
    estimated_weight_kg: 308,
  },
};

export default async function TrackBatchPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let tx: AuditTx | null = null;
  if (id === "demo-sample") {
    tx = DEMO_AUDIT;
  } else if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const { data } = await supabase
      .from("transactions")
      .select(
        "id, amount, status, created_at, materials(title, category, quantity, unit, location), handovers(reference, verified_at), impact_records(created_at, estimated_weight_kg)"
      )
      .eq("id", id)
      .single();
    tx = (data as unknown as AuditTx | null) ?? null;
  }

  if (!tx) notFound();

  const record = Array.isArray(tx.impact_records) ? tx.impact_records[0] : tx.impact_records;
  const batchCode = formatBatchCode(tx.id, tx.handovers?.reference);
  const category = tx.materials?.category ?? "Other";
  const materialClass = getMaterialClass(category);
  const impact = computeSingleLotImpact({
    category,
    quantity: Number(tx.materials?.quantity ?? 0),
    unit: tx.materials?.unit ?? "pieces",
    estimatedWeightKg: record?.estimated_weight_kg,
  });

  const verifiedAt = tx.handovers?.verified_at || record?.created_at;
  const completed = tx.status === "completed";

  // Deterministic tamper-evident audit hash for municipal/IGBC/LEED inspection
  const verificationHash = createHash("sha256")
    .update(
      `${tx.id}|${batchCode}|${tx.materials?.title ?? ""}|${impact.weightKg}|${verifiedAt ?? "pending"}`
    )
    .digest("hex")
    .slice(0, 24)
    .toUpperCase();

  const timeline = [
    {
      label: "1. Lot Listed & Graded",
      done: true,
      detail: `${tx.materials?.title ?? "Material lot"} · ${materialClass} (${category}) in ${tx.materials?.location ?? "Coimbatore"}`,
    },
    {
      label: "2. Buyer Reserved & Seller Accepted",
      done: true,
      detail: `Transaction locked at ₹${Number(tx.amount).toLocaleString("en-IN")} on ${new Date(
        tx.created_at
      ).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" })} IST`,
    },
    {
      label: "3. QR Pass & 6-Digit OTP Issued",
      done: true,
      detail: `Batch reference ${batchCode} generated via server-side handover RPC`,
    },
    {
      label: "4. Dual-Party Physical Handover Verified",
      done: completed,
      detail: completed && verifiedAt
        ? `Confirmed on ${new Date(verifiedAt).toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
            dateStyle: "medium",
            timeStyle: "short",
          })} IST`
        : "Awaiting buyer QR scan & 6-digit OTP confirmation",
    },
  ];

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-forest px-3.5 py-1 text-xs font-extrabold text-sage">
            <ShieldCheck size={14} /> PUBLIC AUDIT TRAIL · {batchCode}
          </span>
          <h1 className="mt-2 text-3xl font-extrabold capitalize">
            {tx.materials?.title ?? "ReLoop Verified Batch"}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink/65">
            <MapPin size={14} className="text-forest" />
            {tx.materials?.location}, Coimbatore · {tx.materials?.quantity} {tx.materials?.unit}
          </p>
        </div>

        {completed && id !== "demo-sample" && (
          <Link href={`/certificate/${tx.id}`} className="btn inline-flex items-center gap-2 text-sm">
            <FileCheck2 size={16} /> Printable Certificate →
          </Link>
        )}
      </div>

      {/* Verified Diversion Summary */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-3xl bg-forest p-5 text-cream">
          <p className="text-xs font-semibold text-sage">Waste Diverted</p>
          <p className="mt-1 text-2xl font-extrabold">{impact.weightKg} kg</p>
          <p className="text-[11px] text-cream/65">~{impact.landfillVolumeM3} m³ landfill saved</p>
        </div>
        <div className="rounded-3xl border border-ink/10 bg-white p-5">
          <p className="flex items-center gap-1 text-xs font-bold text-green-800">
            <Leaf size={13} /> CO₂e Avoided
          </p>
          <p className="mt-1 text-2xl font-extrabold text-forest">{impact.co2SavedKg} kg</p>
          <p className="text-[11px] text-ink/55">{category} embodied factor</p>
        </div>
        <div className="rounded-3xl border border-ink/10 bg-white p-5">
          <p className="text-xs font-bold text-forest">Dumping Fee Saved</p>
          <p className="mt-1 text-2xl font-extrabold text-forest">
            ₹{impact.dumpingCostSavedInr.toLocaleString("en-IN")}
          </p>
          <p className="text-[11px] text-ink/55">vs. informal C&amp;D disposal</p>
        </div>
      </div>

      {/* Immutable Chain-of-Custody Timeline */}
      <section className="space-y-4 rounded-3xl border border-ink/10 bg-white p-6">
        <h2 className="text-lg font-extrabold text-forest">Chain-of-Custody Verification Log</h2>
        <div className="space-y-4">
          {timeline.map((step) => (
            <div key={step.label} className="flex items-start gap-3">
              <span
                className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${
                  step.done ? "bg-forest text-sage" : "bg-ink/10 text-ink/40"
                }`}
              >
                <CheckCircle2 size={14} />
              </span>
              <div>
                <p className="text-sm font-extrabold text-ink">{step.label}</p>
                <p className="text-xs text-ink/65">{step.detail}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-cream/70 px-4 py-3 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-forest">
            <Fingerprint size={15} /> Audit Fingerprint (SHA-256)
          </span>
          <span className="font-mono font-bold tracking-wider text-ink">{verificationHash}</span>
        </div>
      </section>
    </main>
  );
}
