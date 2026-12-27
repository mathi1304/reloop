import Link from "next/link";
import { ArrowRight, Leaf, QrCode, Sparkles, Truck, IndianRupee, ShieldCheck } from "lucide-react";

const STEPS = [
  {
    Icon: Sparkles,
    title: "1. List Surplus in Seconds (1-Line AI Autofill)",
    text: "Upload a site photo and type one sentence (e.g. '200 sq.ft vitrified tiles in RS Puram'). ReLoop extracts category, quantity, Grade A/B/C, Coimbatore locality, and estimated weight automatically.",
  },
  {
    Icon: IndianRupee,
    title: "2. Smart Positive & Negative Pricing",
    text: "Grade A (70%) and Grade B (50%) benchmark against virgin retail prices. For Grade C demolition rubble, ReLoop activates Subsidized Clearance (-₹500 to -₹1,000), saving sellers 50–75% vs. ₹2,000 landfill dumping.",
  },
  {
    Icon: ShieldCheck,
    title: "3. Weighted Coimbatore Buyer Matching",
    text: "Every available lot is ranked 0–100 using Road Distance (Haversine × 1.3, 35%), Grade (30%), Benchmark Value (20%), and Quantity Fit (15%), with quick category chips and sorting.",
  },
  {
    Icon: Truck,
    title: "4. Capacity-Constrained Transport Pooling",
    text: "Nearby Coimbatore pickups cluster onto one Tata Ace (1,000 kg) or Bolero (1,500 kg) on an interactive OpenStreetMap street map. Buyers split the fare by weight while drivers earn higher net profit.",
  },
  {
    Icon: QrCode,
    title: "5. Dual-Party QR + OTP Handover",
    text: "Once a seller accepts a reservation, ReLoop issues a unique QR pass and 6-digit OTP. The buyer scans in-app (or with their phone camera) to verify physical receipt atomically.",
  },
  {
    Icon: Leaf,
    title: "6. Waste Diversion Certificate & CSV Impact Report",
    text: "Verified handovers unlock a printable PDF Waste Diversion Certificate and category-aware kg & CO₂e analytics with one-click CSV reporting.",
  },
];

export default function HowItWorks() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-10">
      <div>
        <span className="rounded-full bg-sage/35 px-3 py-1 text-xs font-bold text-forest">
          6-STAGE CIRCULAR WORKFLOW · COIMBATORE
        </span>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">How ReLoop Works</h1>
        <p className="mt-1 text-sm text-ink/65">
          List it. Match it. Pool it. Prove it — turning Coimbatore construction surplus into
          verified circular supply.
        </p>
      </div>

      <div className="space-y-4">
        {STEPS.map(({ Icon, title, text }) => (
          <div
            key={title}
            className="flex items-start gap-4 rounded-3xl border border-ink/10 bg-white p-5 shadow-xs"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-forest text-sage">
              <Icon size={20} />
            </span>
            <div>
              <h2 className="text-lg font-extrabold text-forest">{title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-ink/70">{text}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <Link href="/marketplace" className="btn inline-flex items-center gap-2 text-sm">
          Explore Marketplace <ArrowRight size={15} />
        </Link>
        <Link
          href="/transport"
          className="rounded-full border border-forest/25 bg-white px-6 py-3 text-sm font-bold text-forest hover:border-forest"
        >
          Try Transport Pooling →
        </Link>
      </div>
    </main>
  );
}
