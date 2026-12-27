import Link from "next/link";

const STEPS = [
  ["List", "Sellers add a photo, quantity, condition, price and area."],
  ["Match", "Buyers search and compare materials nearby."],
  ["Reserve", "The buyer reserves and the seller accepts."],
  ["Pool", "Nearby orders share one vehicle. Buyers arrange transport."],
  ["Prove", "A QR or one-time code confirms the handover."],
  ["Impact", "A certificate and estimated waste diversion are recorded."],
];

export default function HowItWorks() {
  return (
    <main className="mx-auto max-w-3xl space-y-4 px-6 py-10">
      <h1 className="text-3xl font-extrabold">How ReLoop works</h1>
      <p className="text-ink/60">List it. Match it. Prove it.</p>
      {STEPS.map(([title, text], i) => (
        <div key={title} className="flex gap-4 rounded-2xl bg-white p-5">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-forest font-bold text-cream">{i + 1}</span>
          <div><h2 className="font-extrabold">{title}</h2><p className="text-sm text-ink/70">{text}</p></div>
        </div>
      ))}
      <Link href="/marketplace" className="btn">Explore materials →</Link>
    </main>
  );
}