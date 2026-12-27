import Link from "next/link";
import { redirect } from "next/navigation";
import { CheckCircle2, Clock, FileCheck2, MapPin } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { estimateWeightKg } from "@/lib/pricing";

export const dynamic = "force-dynamic";

type Tx = {
  id: string;
  amount: number;
  status: string;
  created_at: string;
  seller_id: string;
  materials: {
    title: string;
    category: string;
    location: string;
    quantity: number;
    unit: string;
  } | null;
};

export default async function History({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  if (!isSupabaseConfigured()) {
    return (
      <main className="mx-auto max-w-3xl space-y-4 px-6 py-10">
        <h1 className="text-3xl font-extrabold">Order history</h1>
        <p className="rounded-3xl border border-ink/10 bg-white p-8 text-center text-sm text-ink/65">
          Sign in with Supabase configured to view your live order &amp; handover history.
        </p>
      </main>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/history");

  const { data } = await supabase
    .from("transactions")
    .select(
      "id, amount, status, created_at, seller_id, materials(title, category, location, quantity, unit)"
    )
    .order("created_at", { ascending: false });

  const all = (data ?? []) as unknown as Tx[];
  const list = status ? all.filter((t) => t.status === status) : all;
  const total = list.reduce((sum, t) => sum + Number(t.amount), 0);
  const totalKg = Math.round(
    list.reduce(
      (sum, t) =>
        sum +
        estimateWeightKg(
          t.materials?.category ?? "Other",
          Number(t.materials?.quantity ?? 0),
          t.materials?.unit ?? "pieces"
        ),
      0
    )
  );

  return (
    <main className="mx-auto max-w-4xl space-y-6 px-6 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">Order History</h1>
          <p className="mt-1 text-sm text-ink/65">
            {list.length} order{list.length === 1 ? "" : "s"} · ₹
            {total.toLocaleString("en-IN")} total · ~{totalKg.toLocaleString("en-IN")} kg
            materials moved
          </p>
        </div>
        <a
          href="/impact/export"
          className="rounded-full border border-forest/20 bg-white px-4 py-2 text-xs font-bold text-forest hover:border-forest"
        >
          Export CSV Report ↓
        </a>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          ["", "All"],
          ["initiated", "In progress"],
          ["completed", "Completed"],
        ].map(([value, label]) => (
          <Link
            key={label}
            href={value ? `/history?status=${value}` : "/history"}
            className={`rounded-full border px-4 py-1.5 text-xs font-bold transition ${
              (status ?? "") === value
                ? "border-forest bg-forest text-cream"
                : "border-ink/15 bg-white text-ink hover:border-forest"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      {!list.length && (
        <div className="rounded-3xl border border-ink/10 bg-white p-10 text-center">
          <p className="font-bold text-ink">No matching orders yet.</p>
          <p className="mt-1 text-sm text-ink/60">
            Reserve a material lot or accept a buyer request to start tracking orders here.
          </p>
          <Link href="/marketplace" className="btn mt-4 text-sm">
            Explore Marketplace →
          </Link>
        </div>
      )}

      <div className="space-y-3">
        {list.map((t) => {
          const completed = t.status === "completed";
          return (
            <div
              key={t.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-ink/10 bg-white p-5 shadow-xs"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-cream px-2.5 py-0.5 text-[11px] font-bold text-forest">
                    {t.seller_id === user.id ? "Sold" : "Bought"}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      completed
                        ? "bg-green-100 text-green-900"
                        : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {completed ? <CheckCircle2 size={12} /> : <Clock size={12} />}
                    {completed ? "Completed" : "In progress"}
                  </span>
                </div>
                <p className="text-lg font-extrabold capitalize">
                  {t.materials?.title ?? "Material Lot"}
                </p>
                <p className="flex flex-wrap items-center gap-x-2 text-xs text-ink/60">
                  {t.materials && (
                    <>
                      <span>
                        {t.materials.quantity} {t.materials.unit}
                      </span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin size={12} /> {t.materials.location}
                      </span>
                      <span>·</span>
                    </>
                  )}
                  <span>
                    {new Date(t.created_at).toLocaleDateString("en-IN", {
                      timeZone: "Asia/Kolkata",
                    })}
                  </span>
                </p>
              </div>

              <div className="text-right">
                <p className="text-xl font-extrabold text-forest">
                  ₹{Number(t.amount).toLocaleString("en-IN")}
                </p>
                <Link
                  href={completed ? `/certificate/${t.id}` : "/handover"}
                  className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-green-800 hover:underline"
                >
                  {completed ? (
                    <>
                      <FileCheck2 size={13} /> Certificate →
                    </>
                  ) : (
                    "Go to Handover →"
                  )}
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
