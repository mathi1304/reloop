import Link from "next/link";

const features = [
  ["♻", "Reuse & Recycle", "Minimise waste at source"],
  ["✓", "QR Handover", "Proof of every exchange"],
  ["⌖", "Local Connections", "Find materials nearby"],
  ["❧", "Sustainable Future", "Less dumping, more reuse"],
];

const cards = ["Connect with local buyers and sellers", "Track every material's journey", "See your estimated impact"];

export default function Home() {
  return (
    <main>
      <section className="relative overflow-hidden bg-forest text-cream">
        <div className="absolute inset-y-0 right-0 hidden w-[55%] bg-cover bg-center lg:block" style={{ backgroundImage: "url(/hero.png)" }}>
          <div className="absolute inset-0 bg-gradient-to-r from-forest via-forest/20 to-transparent" />
        </div>
        <div className="relative px-6 py-14 md:px-16">
          <p className="mb-6 inline-block rounded-full border border-sage/50 px-4 py-2 text-sm font-semibold text-sage">❧ Build a Greener Tomorrow</p>
          <h1 className="text-5xl font-extrabold leading-[0.95] tracking-tight md:text-8xl">
            Give Materials<br />a <em className="text-sage">Second Life.</em>
          </h1>
          <p className="mt-6 max-w-md text-lg text-cream/80">Buy, sell and track construction materials. Reduce waste, save resources and build sustainably.</p>
          <div className="mt-8 flex flex-wrap gap-4">
            <Link href="/marketplace" className="rounded-full bg-cream px-8 py-4 font-semibold text-forest transition hover:-translate-y-0.5">Explore Materials →</Link>
            <Link href="/signup" className="rounded-full border border-cream/60 px-8 py-4 font-semibold transition hover:bg-cream/10">List Your Materials</Link>
          </div>
        </div>
      </section>

      <section className="grid gap-6 border-t border-cream/10 bg-forest px-6 py-6 text-cream sm:grid-cols-2 md:px-16 lg:grid-cols-4">
        {features.map(([icon, title, text]) => (
          <div key={title} className="flex items-center gap-4">
            <span className="text-3xl text-sage">{icon}</span>
            <div><h3 className="font-bold">{title}</h3><p className="text-sm text-cream/70">{text}</p></div>
          </div>
        ))}
      </section>

      <section className="grid items-center gap-8 px-6 py-14 md:px-16 lg:grid-cols-[1fr_2fr]">
        <h2 className="border-t-4 border-sage pt-4 text-4xl font-extrabold">Smarter Construction.<br /><em className="text-green-800">Greener</em> Planet.</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {cards.map((c) => (
            <div key={c} className="rounded-2xl bg-ink/5 p-6 font-semibold">{c}</div>
          ))}
        </div>
      </section>
    </main>
  );
}