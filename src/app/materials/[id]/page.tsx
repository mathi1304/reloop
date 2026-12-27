import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { Leaf, Lock, MapPin, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { scoreListingMatch } from "@/lib/matcher";
import {
  CONDITION_TO_GRADE,
  getMaterialClass,
  suggestPricing,
  type MaterialCondition,
} from "@/lib/pricing";
import { computeSingleLotImpact } from "@/lib/impact";
import { LOCAL_PREVIEW_MATERIALS, type MaterialRecord } from "@/lib/preview-materials";
import SellerListingControls from "@/components/SellerListingControls";

async function reserve(form: FormData) {
  "use server";
  const id = String(form.get("id"));
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/materials/${id}`);
  const { error } = await supabase.rpc("reserve_material", { p_material: id });
  redirect(`/materials/${id}?${error ? `error=${encodeURIComponent(error.message)}` : "sent=1"}`);
}

async function updateListing(form: FormData) {
  "use server";
  const id = String(form.get("id") ?? "");
  if (!isSupabaseConfigured() || !id) redirect("/marketplace");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/materials/${id}`);

  const title = String(form.get("title") ?? "").trim();
  const location = String(form.get("location") ?? "").trim();
  const description = String(form.get("description") ?? "").trim();
  const price = Number(form.get("price"));
  const quantity = Number(form.get("quantity"));

  if (!title || !location || !Number.isFinite(price) || price < 0 || !Number.isFinite(quantity) || quantity <= 0) {
    redirect(`/materials/${id}?error=${encodeURIComponent("Enter valid title, location, quantity, and price.")}`);
  }

  // Explicitly never update status — status transitions belong strictly to RPCs
  const { error } = await supabase
    .from("materials")
    .update({ title, location, description, price, quantity })
    .eq("id", id)
    .eq("seller_id", user.id)
    .eq("status", "available");

  if (error) {
    redirect(`/materials/${id}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath(`/materials/${id}`);
  revalidatePath("/marketplace");
  revalidatePath("/dashboard");
  redirect(`/materials/${id}?updated=1`);
}

async function deleteListing(form: FormData) {
  "use server";
  const id = String(form.get("id") ?? "");
  if (!isSupabaseConfigured() || !id) redirect("/marketplace");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/materials/${id}`);

  const { error } = await supabase
    .from("materials")
    .delete()
    .eq("id", id)
    .eq("seller_id", user.id)
    .eq("status", "available");

  if (error) {
    redirect(`/materials/${id}?error=${encodeURIComponent(error.message)}`);
  }

  revalidatePath("/marketplace");
  revalidatePath("/dashboard");
  redirect("/dashboard");
}

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ sent?: string; updated?: string; error?: string }>;
};

export default async function MaterialDetails({ params, searchParams }: Props) {
  const { id } = await params;
  const { sent, updated, error } = await searchParams;

  let m: (MaterialRecord & { seller_id?: string }) | null = null;
  let signedIn = false;
  let currentUserId: string | null = null;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const [{ data: row }, { data: authData }] = await Promise.all([
      supabase.from("materials").select("*").eq("id", id).single(),
      supabase.auth.getUser(),
    ]);
    m = row as (MaterialRecord & { seller_id?: string }) | null;
    signedIn = Boolean(authData.user);
    currentUserId = authData.user?.id ?? null;
  } else {
    m = LOCAL_PREVIEW_MATERIALS.find((item) => item.id === id) ?? null;
  }

  if (!m) notFound();
  const isOwner = Boolean(currentUserId && m.seller_id && currentUserId === m.seller_id);
  const materialClass = getMaterialClass(m.category);

  const condition = (
    m.condition === "new" || m.condition === "good" || m.condition === "fair"
      ? m.condition
      : "good"
  ) as MaterialCondition;

  const gradeMeta = CONDITION_TO_GRADE[condition];
  const pricing = suggestPricing({
    category: m.category,
    condition,
    quantity: Number(m.quantity),
    unit: m.unit,
    title: m.title,
  });
  const match = scoreListingMatch({
    id: m.id,
    title: m.title,
    category: m.category,
    condition,
    price: Number(m.price),
    quantity: Number(m.quantity),
    unit: m.unit,
    location: m.location,
  });
  const impact = computeSingleLotImpact({
    category: m.category,
    quantity: Number(m.quantity),
    unit: m.unit,
  });

  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-6 py-10 md:grid-cols-2">
      <div className="space-y-4">
        {m.image_url && (
          <img
            src={m.image_url}
            alt={m.title}
            className="w-full rounded-3xl border border-ink/10 object-cover shadow-sm"
          />
        )}

        {/* Match score breakdown card */}
        <div className="rounded-3xl border border-ink/10 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-forest">
              <Sparkles size={15} /> ReLoop Match Score
            </span>
            <span className="rounded-full bg-forest px-3 py-1 text-xs font-extrabold text-sage">
              {match.totalScore}/100 · {match.tier}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            {[
              ["Distance (35%)", match.breakdown.distance],
              ["Grade (30%)", match.breakdown.grade],
              ["Price Value (20%)", match.breakdown.price],
              ["Quantity Fit (15%)", match.breakdown.quantity],
            ].map(([label, score]) => (
              <div key={String(label)} className="space-y-1">
                <div className="flex justify-between font-semibold text-ink/75">
                  <span>{label}</span>
                  <span>{score}%</span>
                </div>
                <div className="h-1.5 rounded-full bg-cream">
                  <div
                    className="h-full rounded-full bg-forest"
                    style={{ width: `${score}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-5">
        <Link href="/marketplace" className="text-sm font-bold text-forest hover:underline">
          ← Back to Marketplace
        </Link>

        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-sage/35 px-3 py-1 text-xs font-bold text-forest">
              {m.category}
            </span>
            <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-ink/75">
              {gradeMeta.label}
            </span>
            <span className="rounded-full bg-cream px-3 py-1 text-xs font-bold text-forest">
              {materialClass === "FINISH" ? "FINISH · Single-Site Lot" : "FUNGIBLE BULK · Poolable"}
            </span>
          </div>
          <h1 className="text-3xl font-extrabold capitalize">{m.title}</h1>
        </div>

        <div className="rounded-3xl bg-white p-5 border border-ink/10 space-y-2">
          <p className="text-3xl font-extrabold text-forest">
            {Number(m.price) <= 0 ? (
              "₹0 · Clearance Lot"
            ) : (
              <>
                ₹{Number(m.price).toLocaleString("en-IN")}{" "}
                <span className="text-sm font-normal text-ink/60">per {m.unit}</span>
              </>
            )}
          </p>
          <p className="text-sm font-semibold text-ink/75">
            {m.quantity} {m.unit} · Total lot ≈ ₹
            {(Number(m.price) * Number(m.quantity)).toLocaleString("en-IN")}
          </p>
          <p className="flex items-center gap-1.5 text-sm text-ink/65">
            <MapPin size={15} className="text-forest" /> {m.location} (~{match.distanceKm} km from
            central Coimbatore)
          </p>
          <p className="text-xs text-green-800 font-semibold">
            Benchmark retail ~₹{pricing.virginBenchmarkUnitPrice}/{m.unit} · Est. savings vs.
            virgin: ₹{pricing.buyerSavingsVsVirginInr.toLocaleString("en-IN")}
          </p>
        </div>

        {m.description && <p className="text-sm leading-relaxed text-ink/75">{m.description}</p>}

        {/* Environmental & logistics summary */}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-2xl bg-forest p-4 text-cream">
            <p className="flex items-center gap-1 text-sage font-bold">
              <Leaf size={14} /> Impact on Reuse
            </p>
            <p className="mt-1 text-lg font-extrabold">{impact.weightKg} kg</p>
            <p className="text-cream/70">~{impact.co2SavedKg} kg CO₂e avoided</p>
          </div>
          <div className="rounded-2xl bg-white border border-ink/10 p-4">
            <p className="flex items-center gap-1 text-forest font-bold">
              <Truck size={14} /> Transport Pooling
            </p>
            <p className="mt-1 text-sm font-bold text-ink">Eligible for shared pickup</p>
            <p className="text-ink/60">Split Tata Ace / Bolero fare after acceptance</p>
          </div>
        </div>

        {updated && (
          <div className="flex items-center gap-2 rounded-2xl bg-sage/35 p-4 text-sm font-bold text-forest">
            <ShieldCheck size={18} />
            Listing details updated cleanly.
          </div>
        )}

        {isOwner && m.status === "available" ? (
          <SellerListingControls
            id={m.id}
            title={m.title}
            price={Number(m.price)}
            quantity={Number(m.quantity)}
            location={m.location}
            description={m.description ?? ""}
            onUpdate={updateListing}
            onDelete={deleteListing}
          />
        ) : sent ? (
          <div className="flex items-center gap-2 rounded-2xl bg-sage/35 p-4 text-sm font-bold text-forest">
            <ShieldCheck size={18} />
            Reservation request sent! Waiting for the seller to accept on their dashboard.
          </div>
        ) : m.status === "available" ? (
          signedIn ? (
            <form action={reserve}>
              <input type="hidden" name="id" value={m.id} />
              <button className="btn w-full">Express interest &amp; reserve lot</button>
            </form>
          ) : (
            <Link
              href={`/login?next=/materials/${m.id}`}
              className="btn inline-flex w-full items-center justify-center gap-2"
            >
              <Lock size={16} /> Sign in to reserve this lot →
            </Link>
          )
        ) : (
          <p className="rounded-2xl bg-ink/5 px-4 py-3 text-center text-sm font-bold capitalize text-ink/65">
            Status: {m.status}
          </p>
        )}

        {error && (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </p>
        )}
      </div>
    </main>
  );
}
