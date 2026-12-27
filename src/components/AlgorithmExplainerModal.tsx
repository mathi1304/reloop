"use client";

import { useState } from "react";
import { Calculator, X, Sparkles, Truck, Leaf, IndianRupee } from "lucide-react";

interface Props {
  buttonLabel?: string;
}

export default function AlgorithmExplainerModal({
  buttonLabel = "How Scoring & Pooling Work",
}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full border border-forest/20 bg-white px-3.5 py-1.5 text-xs font-bold text-forest transition hover:border-forest hover:bg-sage/20"
      >
        <Calculator size={14} />
        {buttonLabel}
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-forest/70 p-4 backdrop-blur-xs"
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[88vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-cream p-6 text-ink shadow-2xl sm:p-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-ink/10 pb-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-widest text-green-800">
                  ReLoop Technical Architecture
                </p>
                <h2 className="mt-1 text-2xl font-extrabold text-forest">
                  How Matching, Pricing &amp; Pooling Work
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close explainer"
                onClick={() => setOpen(false)}
                className="grid h-9 w-9 place-items-center rounded-full bg-white text-forest shadow-xs hover:bg-forest hover:text-cream"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm">
              <section className="rounded-2xl bg-white p-4">
                <h3 className="flex items-center gap-2 font-extrabold text-forest">
                  <Sparkles size={16} className="text-green-800" />
                  1. Weighted Buyer Matching (0–100 Score)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink/75">
                  Every listing is scored against the buyer&apos;s Coimbatore area and filters:
                </p>
                <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs font-semibold sm:grid-cols-4">
                  <div className="rounded-xl bg-cream p-2.5">
                    <p className="text-forest">Distance · 35%</p>
                    <p className="font-normal text-ink/65">Haversine × 1.3 road factor</p>
                  </div>
                  <div className="rounded-xl bg-cream p-2.5">
                    <p className="text-forest">Grade · 30%</p>
                    <p className="font-normal text-ink/65">Grade A / B / C fit</p>
                  </div>
                  <div className="rounded-xl bg-cream p-2.5">
                    <p className="text-forest">Price · 20%</p>
                    <p className="font-normal text-ink/65">vs. virgin benchmark</p>
                  </div>
                  <div className="rounded-xl bg-cream p-2.5">
                    <p className="text-forest">Quantity · 15%</p>
                    <p className="font-normal text-ink/65">Lot size match</p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl bg-white p-4">
                <h3 className="flex items-center gap-2 font-extrabold text-forest">
                  <IndianRupee size={16} className="text-green-800" />
                  2. Smart Positive &amp; Negative Pricing
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink/75">
                  <b>Grade A (New)</b> prices at <b>70%</b> of virgin retail and{" "}
                  <b>Grade B (Good)</b> at <b>50%</b>. For <b>Grade C demolition rubble</b>, ReLoop
                  activates <b>Subsidized Clearance (-₹500 to -₹1,000)</b> — saving sellers{" "}
                  <b>50–75%</b> versus ₹2,000 illegal/landfill dumping while subsidizing haulage to
                  recyclers or the Pollachi Road C&amp;D Plant.
                </p>
              </section>

              <section className="rounded-2xl bg-white p-4">
                <h3 className="flex items-center gap-2 font-extrabold text-forest">
                  <Truck size={16} className="text-green-800" />
                  3. Capacity-Constrained Transport Pooling
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink/75">
                  Nearby Coimbatore pickups (within 12 km road legs) are clustered using nearest-neighbor
                  routing under vehicle payload caps (<b>Tata Ace 1,000 kg</b> or{" "}
                  <b>Bolero 1,500 kg</b>). Total vehicle fare splits proportionally by weight:
                </p>
                <p className="mt-2 rounded-xl bg-forest px-3 py-2 font-mono text-xs text-sage">
                  Buyer Share = Vehicle Quote × (Order kg / Total Pooled kg)
                  <br />
                  Driver Net Profit = Vehicle Quote − Est. Fuel − Maintenance Buffer
                </p>
              </section>

              <section className="rounded-2xl bg-white p-4">
                <h3 className="flex items-center gap-2 font-extrabold text-forest">
                  <Leaf size={16} className="text-green-800" />
                  4. Category-Aware CO₂e &amp; Verified Handover
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink/75">
                  Dual-party QR + 6-digit OTP verification triggers an immutable Supabase RPC
                  (`verify_handover`) that logs weight diverted using category-specific factors
                  (e.g., Steel 1.85 kg CO₂e/kg, Tiles 0.74 kg CO₂e/kg, Bricks 0.24 kg CO₂e/kg) and
                  issues a printable Waste Diversion Certificate.
                </p>
              </section>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
