import Link from "next/link";
import { MapPin, Sparkles, SlidersHorizontal } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { CATEGORIES } from "@/lib/constants";
import { COIMBATORE_LOCALITIES } from "@/lib/coimbatore";
import { rankListingsForBuyer, type MatchableListing } from "@/lib/matcher";
import { CONDITION_TO_GRADE, type MaterialCondition } from "@/lib/pricing";
import AlgorithmExplainerModal from "@/components/AlgorithmExplainerModal";

type Props = {
  searchParams: Promise<{
    q?: string;
    category?: string;
    location?: string;
    near?: string;
    condition?: string;
    max?: string;
        sort?: string;
  }>;
};

type MaterialRow = MatchableListing & {
  image_url: string | null;
  description: string | null;
  status: string;
};

const LOCAL_PREVIEW_MATERIALS: MaterialRow[] = [
  {
    id: "preview-tiles",
    title: "Unused Vitrified Floor Tiles (600x600mm)",
    category: "Tiles",
    condition: "new",
    price: 44,
    quantity: 180,
    unit: "sq.ft",
    location: "RS Puram",
    image_url: null,
    description: "Unopened boxes left over from residential handover.",
    status: "available",
  },
  {
    id: "preview-bricks",
    title: "Salvaged Chamber Red Bricks",
    category: "Bricks & Blocks",
    condition: "good",
    price: 6,
    quantity: 500,
    unit: "pieces",
    location: "Peelamedu",
    image_url: null,
    description: "Cleanly stacked bricks from compound wall remodel.",
    status: "available",
  },
  {
    id: "preview-rubble",
    title: "Demolition Brick Rubble (Subsidized Clearance)",
    category: "Bricks & Blocks",
    condition: "fair",
    price: 0,
    quantity: 450,
    unit: "pieces",
    location: "Singanallur",
    image_url: null,
    description: "Grade C rubble lot for landfill-free road/fill reuse.",
    status: "available",
  },
  {
    id: "preview-steel",
    title: "12mm TMT Steel Rebar Surplus",
    category: "Steel",
    condition: "good",
    price: 46,
    quantity: 220,
    unit: "kg",
    location: "Saravanampatti",
    image_url: null,
    description: "Straight lengths from commercial slab pouring.",
    status: "available",
  },
];

export default async function Marketplace({ searchParams }: Props) {
    const { sort } = await searchParams;
  const { q, category, location, near, condition, max } = await searchParams;
  const configured = isSupabaseConfigured();

  let materials: MaterialRow[] = [];
  let error: { message: string } | null = null;

  if (configured) {
    const supabase = await createClient();
    let query = supabase
      .from("materials")
      .select("*")
      .eq("status", "available")
      .order("created_at", { ascending: false });

    if (q) query = query.ilike("title", `%${q}%`);
    if (category) query = query.eq("category", category);
    if (location) query = query.ilike("location", `%${location}%`);
    if (condition && ["new", "good", "fair"].includes(condition)) {
      query = query.eq("condition", condition);
    }
    if (max) query = query.lte("price", Number(max));

    const res = await query;
    materials = (res.data ?? []) as unknown as MaterialRow[];
    error = res.error;
  } else {
    materials = LOCAL_PREVIEW_MATERIALS.filter((m) => {
      if (q && !m.title.toLowerCase().includes(q.toLowerCase())) return false;
      if (category && m.category !== category) return false;
      if (location && !m.location.toLowerCase().includes(location.toLowerCase())) return false;
      if (condition && m.condition !== condition) return false;
      if (max && m.price > Number(max)) return false;
      return true;
    });
  }

  const preferredCondition =
    condition === "new" || condition === "good" || condition === "fair"
      ? (condition as MaterialCondition)
      : undefined;

  const ranked = rankListingsForBuyer(
    materials.map((m) => ({
      ...m,
      price: Number(m.price),
      quantity: Number(m.quantity),
      condition: (
        m.condition === "new" || m.condition === "good" || m.condition === "fair"
          ? m.condition
          : "good"
      ) as MaterialCondition,
    })),
    {
      buyerLocation: near || location || "Gandhipuram",
      preferredCondition,
      maxUnitPrice: max ? Number(max) : undefined,
      category: category || undefined,
    }
  );
  if (sort === "price") ranked.sort((a, b) => a.price - b.price);
  if (sort === "near") ranked.sort((a, b) => a.match.distanceKm - b.match.distanceKm);
  const activeBuyerArea = near || location || "Gandhipuram";

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 rounded-full bg-sage/35 px-3 py-1 text-xs font-bold text-forest">
            <Sparkles size={13} /> Weighted Matching Active · Ranked near {activeBuyerArea}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold">Coimbatore Material Marketplace</h1>
          <p className="mt-1 text-sm text-ink/65">
            Scored 0–100 by road distance (35%), grade (30%), benchmark value (20%), and quantity
            fit (15%).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <AlgorithmExplainerModal buttonLabel="How Match Score Works" />
          <Link
            href="/materials/new"
            className="rounded-full border border-forest/20 bg-white px-4 py-2 text-sm font-bold text-forest hover:border-forest"
          >
            + List Material
          </Link>
          <Link href="/dashboard" className="btn text-sm">
            Dashboard →
          </Link>
        </div>
      </div>

      <form className="grid gap-3 rounded-3xl border border-ink/10 bg-white p-4 shadow-xs sm:grid-cols-2 lg:grid-cols-6">
        <input name="q" defaultValue={q} placeholder="Search tiles, bricks..." className="field" />
        <select name="category" defaultValue={category ?? ""} className="field">
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select name="near" defaultValue={near ?? ""} className="field">
          <option value="">Match near: Gandhipuram</option>
          {COIMBATORE_LOCALITIES.map((loc) => (
            <option key={loc.name} value={loc.name}>
              Near {loc.name}
            </option>
          ))}
        </select>
        <select name="condition" defaultValue={condition ?? ""} className="field">
          <option value="">Any grade</option>
          <option value="new">Grade A (New)</option>
          <option value="good">Grade B (Good)</option>
          <option value="fair">Grade C (Fair / Clearance)</option>
        </select>
        <input
          name="max"
          type="number"
          min="0"
          defaultValue={max}
          placeholder="Max ₹ / unit"
          className="field"
        />
        <button className="btn inline-flex items-center justify-center gap-2 text-sm">
          <SlidersHorizontal size={15} /> Match &amp; Filter
        </button>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        {["", ...CATEGORIES].map((c) => (
          <Link
            key={c}
            href={{ pathname: "/marketplace", query: { q, near, condition, max, sort, category: c } }}
            className={`rounded-full border px-4 py-1.5 text-xs font-bold transition ${
              (category ?? "") === c ? "border-forest bg-forest text-cream" : "border-ink/15 bg-white hover:border-forest"
            }`}
          >
            {c || "All"}
          </Link>
        ))}
        <span className="ml-auto text-xs font-semibold text-ink/60">{ranked.length} results · Sort:</span>
        {[["", "Best match"], ["price", "Lowest price"], ["near", "Nearest"]].map(([value, label]) => (
          <Link
            key={label}
            href={{ pathname: "/marketplace", query: { q, near, condition, max, category, sort: value } }}
            className={`text-xs font-bold ${(sort ?? "") === value ? "text-forest underline" : "text-ink/50"}`}
          >
            {label}
          </Link>
        ))}
      </div>
      {error && (
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
          {error.message}
        </p>
      )}

      {!ranked.length && (
        <div className="rounded-3xl border border-ink/10 bg-white p-10 text-center">
          <p className="text-lg font-bold">No matching materials found.</p>
          <p className="mt-1 text-sm text-ink/60">
            Try clearing one of the filters or browsing all Coimbatore areas.
          </p>
          <Link href="/marketplace" className="btn mt-4 text-sm">
            Reset filters
          </Link>
        </div>
      )}

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {ranked.map((m) => {
          const gradeMeta = CONDITION_TO_GRADE[m.condition] ?? CONDITION_TO_GRADE.good;
          const isFreeClearance = m.price <= 0;

          return (
            <Link
              key={m.id}
              href={`/materials/${m.id}`}
              className="group flex flex-col overflow-hidden rounded-3xl border border-ink/10 bg-white shadow-xs transition hover:-translate-y-1 hover:shadow-xl"
            >
              <div className="relative h-48 w-full bg-forest/10">
                {m.image_url ? (
                  <img
                    src={m.image_url}
                    alt={m.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="grid h-full place-items-center text-xs font-bold text-ink/40">
                    No photo
                  </div>
                )}

                <span className="absolute left-3 top-3 rounded-full bg-forest/90 px-3 py-1 text-xs font-extrabold text-sage shadow-sm backdrop-blur-xs">
                  {m.match.totalScore}% Match · {m.match.tier}
                </span>

                <span className="absolute right-3 top-3 rounded-full bg-cream/95 px-2.5 py-1 text-[11px] font-bold text-forest">
                  Grade {gradeMeta.grade}
                </span>
              </div>

              <div className="flex flex-1 flex-col space-y-2.5 p-5">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wide text-green-800">
                  <span>{m.category}</span>
                  <span className="font-semibold normal-case text-ink/55">
                    ~{m.match.distanceKm} km road
                  </span>
                </div>

                <h2 className="line-clamp-1 text-lg font-extrabold capitalize text-ink">
                  {m.title}
                </h2>

                <div className="flex items-baseline justify-between gap-2">
                  {isFreeClearance ? (
                    <span className="rounded-full bg-amber-100 px-3 py-0.5 text-sm font-extrabold text-amber-900">
                      ₹0 · Clearance Lot
                    </span>
                  ) : (
                    <p className="text-xl font-extrabold text-forest">
                      ₹{m.price.toLocaleString("en-IN")}{" "}
                      <span className="text-xs font-normal text-ink/55">/ {m.unit}</span>
                    </p>
                  )}
                  <span className="text-xs font-semibold text-ink/60">
                    {m.quantity} {m.unit}
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  {m.match.reasons.slice(0, 2).map((reason) => (
                    <span
                      key={reason}
                      className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-semibold text-forest"
                    >
                      {reason}
                    </span>
                  ))}
                </div>

                <p className="mt-auto flex items-center gap-1 pt-2 text-xs font-medium text-ink/60">
                  <MapPin size={13} className="shrink-0 text-forest" />
                  {m.location} · <span className="capitalize">{m.condition}</span>
                </p>
              </div>
            </Link>
          );
        })}
      </div>
    </main>
  );
}
