import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { CATEGORIES } from "@/lib/constants";

type Props = { searchParams: Promise<{ q?: string; category?: string; location?: string; max?: string }> };

export default async function Marketplace({ searchParams }: Props) {
  const { q, category, location, max } = await searchParams;
  const supabase = await createClient();
  let query = supabase.from("materials").select("*").eq("status", "available").order("created_at", { ascending: false });
  if (q) query = query.ilike("title", `%${q}%`);
  if (category) query = query.eq("category", category);
  if (location) query = query.ilike("location", `%${location}%`);
  if (max) query = query.lte("price", Number(max));
  const { data: materials, error } = await query;

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-extrabold">Marketplace</h1>
        <Link href="/dashboard" className="font-semibold">Dashboard →</Link>
      </div>
      <form className="grid gap-3 sm:grid-cols-5">
        <input name="q" defaultValue={q} placeholder="Search" className="field" />
        <select name="category" defaultValue={category} className="field">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <input name="location" defaultValue={location} placeholder="Area" className="field" />
        <input name="max" type="number" min="0" defaultValue={max} placeholder="Max ₹" className="field" />
        <button className="btn">Apply</button>
      </form>
      {error && <p className="text-red-700">{error.message}</p>}
      {!materials?.length && <p className="text-ink/60">No materials found.</p>}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {materials?.map((m) => (
          <Link key={m.id} href={`/materials/${m.id}`} className="overflow-hidden rounded-2xl bg-white transition hover:-translate-y-1 hover:shadow-lg">
            {m.image_url && <img src={m.image_url} alt={m.title} className="h-48 w-full object-cover" />}
            <div className="p-4">
              <p className="text-xs font-semibold uppercase text-green-800">{m.category}</p>
              <h2 className="text-lg font-bold">{m.title}</h2>
              <p className="font-semibold">₹{m.price} <span className="font-normal text-ink/60">/ unit · {m.quantity} {m.unit}</span></p>
              <p className="text-sm text-ink/60">⌖ {m.location} · <span className="capitalize">{m.condition}</span></p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}