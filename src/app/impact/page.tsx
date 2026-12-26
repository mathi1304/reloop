import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// rough assumed weight per unit, in kg
const KG: Record<string, number> = { kg: 1, bags: 50, pieces: 2, "sq.ft": 2 };

export default async function Impact() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase.from("impact_records").select("quantity, unit");
  const records = data ?? [];
  const units = records.reduce((s, r) => s + Number(r.quantity), 0);
  const kg = records.reduce((s, r) => s + Number(r.quantity) * (KG[r.unit] ?? 1), 0);

  const stats = [
    ["Handovers completed", records.length],
    ["Units reused", units],
    ["Estimated waste diverted", `${Math.round(kg)} kg`],
  ];

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-6 py-10">
      <h1 className="text-3xl font-extrabold">Impact dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-3xl bg-forest p-6 text-cream">
            <p className="text-sm text-sage">{label}</p>
            <p className="text-4xl font-extrabold">{value}</p>
          </div>
        ))}
      </div>
      <p className="text-sm text-ink/60">Weight is a rough estimate from assumed averages: 2 kg per piece or sq.ft, 50 kg per bag.</p>
    </main>
  );
}