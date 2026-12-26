"use client";
import { useState } from "react";

const ORDERS = [
  { id: 1, buyer: "Buyer A", area: "Gandhipuram", item: "Floor tiles", kg: 300 },
  { id: 2, buyer: "Buyer B", area: "Peelamedu", item: "Bricks", kg: 500 },
  { id: 3, buyer: "Buyer C", area: "Saravanampatti", item: "Wooden doors", kg: 120 },
  { id: 4, buyer: "Buyer D", area: "Singanallur", item: "Steel rods", kg: 200 },
];
const COST = 4000;

export default function Transport() {
  const [picked, setPicked] = useState([1, 2]);
  const group = ORDERS.filter((o) => picked.includes(o.id));
  const total = group.reduce((sum, o) => sum + o.kg, 0);
  const toggle = (id: number) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-6 py-10">
      <span className="rounded-full bg-amber-200 px-3 py-1 text-xs font-bold">DEMO DATA</span>
      <h1 className="text-3xl font-extrabold">Transport pooling</h1>
      <p className="text-ink/60">Select nearby orders to share one vehicle. ReLoop only coordinates; buyers book and pay an independent transporter.</p>
      {ORDERS.map((o) => (
        <label key={o.id} className="flex cursor-pointer items-center gap-4 rounded-2xl bg-white p-4">
          <input type="checkbox" checked={picked.includes(o.id)} onChange={() => toggle(o.id)} className="h-5 w-5 accent-forest" />
          <div className="flex-1">
            <p className="font-bold">{o.buyer} · {o.area}</p>
            <p className="text-sm text-ink/60">{o.item} · {o.kg} kg</p>
          </div>
          {picked.includes(o.id) && <p className="font-extrabold">≈ ₹{Math.round((COST * o.kg) / total)}</p>}
        </label>
      ))}
      <div className="rounded-3xl bg-forest p-6 text-cream">
        <p className="text-sage">Example vehicle quote</p>
        <p className="text-4xl font-extrabold">₹{COST}</p>
        <p>{group.length} orders · {total} kg · split by weight</p>
      </div>
    </main>
  );
}