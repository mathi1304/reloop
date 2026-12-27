import Link from "next/link";
import { ArrowRight, Leaf, QrCode, ShieldCheck, Sparkles, Truck } from "lucide-react";

const features = [
  {
    Icon: Sparkles,
    title: "1-Line AI Listing",
    text: "Autofill category, grade & smart price from one sentence",
  },
  {
    Icon: Leaf,
    title: "Positive & Negative Pricing",
    text: "Fair Grade A/B rates + subsidized Grade C rubble clearance",
  },
  {
    Icon: Truck,
    title: "Transport Pooling",
    text: "Cluster Coimbatore pickups on one Tata Ace or Bolero trip",
  },
  {
    Icon: QrCode,
    title: "QR Handover & Certificate",
    text: "Dual-party OTP verification + printable diversion PDF",
  },
];

const stages = [
  {
    step: "01",
    title: "List surplus in seconds",
    desc: "Upload a site photo and type one line — ReLoop detects Coimbatore locality, weight, Grade A/B/C, and benchmark pricing.",
    href: "/materials/new",
    cta: "Try AI Listing →",
  },
  {
    step: "02",
    title: "Weighted buyer matching",
    desc: "Every lot is ranked 0–100 by road distance (35%), material grade (30%), benchmark value (20%), and quantity fit (15%).",
    href: "/marketplace",
    cta: "Browse Marketplace →",
  },
  {
    step: "03",
    title: "Pool pickups & prove impact",
    desc: "Split truck fares proportionally by weight, verify physical receipt via QR + OTP, and issue a Waste Diversion Certificate.",
    href: "/transport",
    cta: "Plan Transport Pool →",
  },
];

export default function Home() {
  return (
    <main>
      <section
        className="relative overflow-hidden bg-forest text-cream"
        style={{
          backgroundImage:
            "radial-gradient(circle at 85% 20%, rgba(155, 196, 128, 0.24), transparent 45%), radial-gradient(circle at 60% 90%, rgba(155, 196, 128, 0.14), transparent 40%)",
        }}
      >
        <div className="relative mx-auto max-w-6xl px-6 py-16 md:px-12 md:py-20">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-sage/50 px-4 py-2 text-xs font-bold uppercase tracking-wider text-sage">
            <ShieldCheck size={14} /> Coimbatore Circular Construction Network
          </p>
          <h1 className="text-5xl font-extrabold leading-[0.95] tracking-tight md:text-7xl">
            Give Materials
            <br />a <em className="text-sage">Second Life.</em>
          </h1>
          <p className="mt-6 max-w-xl text-lg text-cream/80">
            Divert construction &amp; demolition surplus from Coimbatore landfills. Smart pricing,
            weighted buyer matching, pooled Tata Ace/Bolero logistics, and QR-verified certificates.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-2 rounded-full bg-cream px-7 py-3.5 font-bold text-forest transition hover:brightness-95"
            >
              Explore Marketplace <ArrowRight size={17} />
            </Link>
            <Link
              href="/transport"
              className="inline-flex items-center gap-2 rounded-full bg-sage/20 border border-sage/60 px-7 py-3.5 font-bold text-sage transition hover:bg-sage/30"
            >
              <Truck size={17} /> Transport Pooling
            </Link>
            <Link
              href="/signup"
              className="rounded-full border border-cream/50 px-7 py-3.5 font-semibold text-cream transition hover:bg-cream/10"
            >
              List Your Materials
            </Link>
          </div>
        </div>
      </section>

      <section className="border-t border-cream/10 bg-[#0f1c14] text-cream">
        <div className="mx-auto grid max-w-6xl gap-6 px-6 py-8 sm:grid-cols-2 md:px-12 lg:grid-cols-4">
          {features.map(({ Icon, title, text }) => (
            <div key={title} className="flex items-start gap-3.5">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sage/20 text-sage">
                <Icon size={20} />
              </span>
              <div>
                <h3 className="font-bold">{title}</h3>
                <p className="mt-0.5 text-xs text-cream/70">{text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl space-y-8 px-6 py-14 md:px-12">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="border-t-4 border-sage pt-4 text-3xl font-extrabold md:text-4xl">
            Smarter Construction. <em className="text-green-800">Greener</em> Coimbatore.
          </h2>
          <p className="max-w-md text-sm text-ink/65">
            Built for builders, renovators, and recyclers across RS Puram, Peelamedu,
            Saravanampatti, Singanallur, Gandhipuram, and Pollachi Road.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {stages.map((s) => (
            <div
              key={s.step}
              className="flex flex-col justify-between rounded-3xl border border-ink/10 bg-white p-6 shadow-xs"
            >
              <div>
                <span className="text-xs font-extrabold tracking-widest text-green-800">
                  STAGE {s.step}
                </span>
                <h3 className="mt-2 text-xl font-extrabold text-forest">{s.title}</h3>
                <p className="mt-2 text-sm text-ink/70">{s.desc}</p>
              </div>
              <Link href={s.href} className="mt-5 inline-block text-sm font-bold text-forest hover:underline">
                {s.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
