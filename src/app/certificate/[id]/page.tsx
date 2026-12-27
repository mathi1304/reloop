import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck, Leaf, Recycle, IndianRupee } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { computeSingleLotImpact, formatBatchCode } from "@/lib/impact";
import PrintButton from "@/components/PrintButton";

type Tx = {
  id: string;
  amount: number;
  status: string;
  materials: {
    title: string;
    category: string;
    quantity: number;
    unit: string;
    location: string;
  } | null;
  handovers: { reference: string; verified_at: string | null } | null;
  impact_records: { created_at: string; estimated_weight_kg: number | null } | Array<{ created_at: string; estimated_weight_kg: number | null }> | null;
};

export default async function Certificate({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase
    .from("transactions")
    .select(
      "id, amount, status, materials(title, category, quantity, unit, location), handovers(reference, verified_at), impact_records(created_at, estimated_weight_kg)"
    )
    .eq("id", id)
    .single();

  const t = data as unknown as Tx | null;
  if (!t || t.status !== "completed") notFound();

  const record = Array.isArray(t.impact_records) ? t.impact_records[0] : t.impact_records;
  const batchCode = formatBatchCode(t.id, t.handovers?.reference);
  const impact = computeSingleLotImpact({
    category: t.materials?.category ?? "Other",
    quantity: Number(t.materials?.quantity ?? 0),
    unit: t.materials?.unit ?? "pieces",
    estimatedWeightKg: record?.estimated_weight_kg,
  });

  const verifiedDate = t.handovers?.verified_at || record?.created_at;

  return (
    <main className="mx-auto my-10 max-w-3xl px-4">
      <style>{`@media print { header { display: none !important; } body { background: white !important; } }`}</style>

      <article className="rounded-3xl border-4 border-sage bg-white p-8 shadow-xl sm:p-12">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-ink/10 pb-6">
          <div>
            <p className="text-3xl font-extrabold text-forest">
              reloop<span className="text-sage">.</span>
            </p>
            <p className="text-xs font-semibold uppercase tracking-widest text-ink/50">
              Coimbatore Circular Construction Ledger
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-xs font-extrabold text-sage">
            <ShieldCheck size={16} /> QR-VERIFIED DIVERSION
          </div>
        </div>

        <div className="mt-8 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-green-800">
            Certificate of Construction Waste Diversion
          </p>
          <h1 className="mt-2 text-3xl font-extrabold text-forest sm:text-4xl">
            Material Handover Certificate
          </h1>
          <p className="mt-4 text-xl font-bold capitalize text-ink">
            {t.materials?.title ?? "Reclaimed Construction Material"}
          </p>
          <p className="mt-1 text-sm text-ink/65">
            {t.materials?.category} · {t.materials?.quantity} {t.materials?.unit} ·{" "}
            {t.materials?.location}, Coimbatore · Transaction Value ₹
            {Number(t.amount).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-forest p-5 text-center text-cream">
            <Recycle size={20} className="mx-auto text-sage" />
            <p className="mt-2 text-2xl font-extrabold">{impact.weightKg} kg</p>
            <p className="text-xs text-cream/70">Waste Diverted from Landfill</p>
          </div>
          <div className="rounded-2xl bg-cream p-5 text-center text-forest">
            <Leaf size={20} className="mx-auto text-green-800" />
            <p className="mt-2 text-2xl font-extrabold">{impact.co2SavedKg} kg</p>
            <p className="text-xs text-ink/65">Estimated CO₂e Saved</p>
          </div>
          <div className="rounded-2xl bg-cream p-5 text-center text-forest">
            <IndianRupee size={20} className="mx-auto text-green-800" />
            <p className="mt-2 text-2xl font-extrabold">
              ₹{impact.dumpingCostSavedInr.toLocaleString("en-IN")}
            </p>
            <p className="text-xs text-ink/65">Saved vs. Dumping</p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-ink/10 pt-6 text-xs text-ink/65">
          <div className="space-y-1">
            <p>
              <b>Batch Code:</b> <span className="font-mono">{batchCode}</span>
            </p>
            <p>
              <b>Transaction ID:</b> <span className="font-mono">{t.id}</span>
            </p>
          </div>
          <div className="text-right">
            {verifiedDate && (
              <p>
                <b>Verified On:</b>{" "}
                {new Date(verifiedDate).toLocaleString("en-IN", {
                  timeZone: "Asia/Kolkata",
                  dateStyle: "medium",
                  timeStyle: "short",
                })}{" "}
                IST
              </p>
            )}
            <p className="text-[11px] text-ink/50">
              Verified via dual-party QR + 6-digit OTP handover
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-center gap-3 print:hidden">
          <PrintButton />
          <Link
            href={`/track/${t.id}`}
            className="rounded-full border border-forest/25 bg-white px-5 py-3 text-sm font-bold text-forest hover:border-forest"
          >
            Public Audit Trail →
          </Link>
        </div>
      </article>
    </main>
  );
}
