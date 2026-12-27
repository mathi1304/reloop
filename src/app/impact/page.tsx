import { redirect } from "next/navigation";
import { Leaf, Recycle, IndianRupee, CheckCircle2, Download } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { aggregateImpact, type ImpactRecordInput } from "@/lib/impact";

export const dynamic = "force-dynamic";

type ImpactRow = {
  quantity: number;
  unit: string;
  estimated_weight_kg: number | null;
  materials: { category: string } | null;
  transactions: { buyer_id: string; seller_id: string; amount: number } | null;
};

export default async function Impact() {
  if (!isSupabaseConfigured()) {
    return (
      <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
        <h1 className="text-3xl font-extrabold">Impact &amp; Waste Diversion Analytics</h1>
        <p className="rounded-3xl border border-ink/10 bg-white p-8 text-sm text-ink/65">
          Sign in with Supabase configured to view live Coimbatore diversion analytics and download
          your CSV impact report.
        </p>
      </main>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/impact");

  const { data } = await supabase
    .from("impact_records")
    .select(
      "quantity, unit, estimated_weight_kg, materials(category), transactions(buyer_id, seller_id, amount)"
    );

  const rows = (data ?? []) as unknown as ImpactRow[];

  const toInput = (r: ImpactRow): ImpactRecordInput => ({
    quantity: Number(r.quantity),
    unit: r.unit,
    category: r.materials?.category ?? "Other",
    estimatedWeightKg: r.estimated_weight_kg,
    amountInr: r.transactions?.amount ?? 0,
  });

  const platform = aggregateImpact(rows.map(toInput));
  const personal = aggregateImpact(
    rows
      .filter(
        (r) => r.transactions?.buyer_id === user.id || r.transactions?.seller_id === user.id
      )
      .map(toInput)
  );

  const platformCards = [
    {
      Icon: CheckCircle2,
      label: "Verified Handovers",
      value: String(platform.handoversCount),
      sub: `${platform.totalUnits.toLocaleString("en-IN")} units reused`,
    },
    {
      Icon: Recycle,
      label: "Waste Diverted (Est.)",
      value: `${platform.totalWeightKg.toLocaleString("en-IN")} kg`,
      sub: `~${platform.landfillVolumeSavedM3} m³ landfill saved`,
    },
    {
      Icon: Leaf,
      label: "CO₂e Emissions Avoided",
      value: `${platform.totalCo2SavedKg.toLocaleString("en-IN")} kg`,
      sub: "Category-specific embodied factors",
    },
    {
      Icon: IndianRupee,
      label: "Dumping Fees Avoided",
      value: `₹${platform.dumpingCostSavedInr.toLocaleString("en-IN")}`,
      sub: "vs. ₹2,000/lot landfill disposal",
    },
  ];

  const maxCatWeight = Math.max(1, ...platform.byCategory.map((c) => c.weightKg));

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="rounded-full bg-sage/35 px-3 py-1 text-xs font-bold text-forest">
            COIMBATORE CIRCULAR IMPACT
          </span>
          <h1 className="mt-2 text-3xl font-extrabold">Impact &amp; Waste Diversion Analytics</h1>
          <p className="mt-1 text-sm text-ink/65">
            Real-time C&amp;D material diversion calculated from verified QR handovers using
            category-specific density and embodied carbon factors.
          </p>
        </div>
        <a
          href="/impact/export"
          className="btn inline-flex items-center gap-2 text-sm"
        >
          <Download size={15} /> Download CSV Report
        </a>
      </div>

      {/* Platform-wide KPIs */}
      <section className="space-y-3">
        <h2 className="text-sm font-extrabold uppercase tracking-wider text-forest">
          Coimbatore Platform Totals
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {platformCards.map(({ Icon, label, value, sub }) => (
            <div key={label} className="rounded-3xl bg-forest p-6 text-cream shadow-md">
              <div className="flex items-center justify-between text-sage">
                <p className="text-xs font-bold uppercase tracking-wide">{label}</p>
                <Icon size={18} />
              </div>
              <p className="mt-2 text-3xl font-extrabold">{value}</p>
              <p className="mt-1 text-xs text-cream/65">{sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Personal vs Category breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-4 rounded-3xl border border-ink/10 bg-white p-6">
          <h2 className="text-lg font-extrabold">Your Verified Contribution</h2>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-cream/70 p-4">
              <p className="text-xs font-semibold text-ink/60">Your Handovers</p>
              <p className="mt-1 text-2xl font-extrabold text-forest">
                {personal.handoversCount}
              </p>
            </div>
            <div className="rounded-2xl bg-cream/70 p-4">
              <p className="text-xs font-semibold text-ink/60">Your Waste Diverted</p>
              <p className="mt-1 text-2xl font-extrabold text-forest">
                {personal.totalWeightKg} kg
              </p>
            </div>
            <div className="rounded-2xl bg-cream/70 p-4">
              <p className="text-xs font-semibold text-ink/60">Your CO₂e Avoided</p>
              <p className="mt-1 text-2xl font-extrabold text-green-800">
                {personal.totalCo2SavedKg} kg
              </p>
            </div>
            <div className="rounded-2xl bg-cream/70 p-4">
              <p className="text-xs font-semibold text-ink/60">Dumping Saved</p>
              <p className="mt-1 text-2xl font-extrabold text-forest">
                ₹{personal.dumpingCostSavedInr.toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        </section>

        <section className="space-y-4 rounded-3xl border border-ink/10 bg-white p-6">
          <h2 className="text-lg font-extrabold">Diversion by Material Category</h2>
          {platform.byCategory.length === 0 ? (
            <p className="text-sm text-ink/60">
              Complete a QR-verified handover to populate category diversion metrics.
            </p>
          ) : (
            <div className="space-y-3">
              {platform.byCategory.map((cat) => (
                <div key={cat.category} className="space-y-1">
                  <div className="flex justify-between text-xs font-bold">
                    <span>
                      {cat.category} ({cat.count} lot{cat.count === 1 ? "" : "s"})
                    </span>
                    <span className="text-forest">
                      {cat.weightKg} kg · {cat.co2SavedKg} kg CO₂e
                    </span>
                  </div>
                  <div className="h-2.5 overflow-hidden rounded-full bg-cream">
                    <div
                      className="h-full rounded-full bg-forest"
                      style={{ width: `${Math.round((cat.weightKg / maxCatWeight) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <p className="rounded-2xl border border-ink/10 bg-white/75 p-4 text-xs text-ink/65">
        <b>Methodology note:</b> Weights and CO₂e reductions are transparent engineering estimates
        calculated per category (e.g., Bricks 3.2 kg/pc &amp; 0.24 kg CO₂e/kg; Tiles 2.2 kg/sq.ft
        &amp; 0.74 kg CO₂e/kg; Steel 1.85 kg CO₂e/kg) and ₹2,000 average C&amp;D haulage/dumping
        cost avoided per verified lot.
      </p>
    </main>
  );
}
