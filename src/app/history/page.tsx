import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Tx = { id: string; amount: number; status: string; created_at: string; seller_id: string; materials: { title: string; location: string } | null };

export default async function History({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase.from("transactions")
    .select("id, amount, status, created_at, seller_id, materials(title, location)")
    .order("created_at", { ascending: false });
  const all = (data ?? []) as unknown as Tx[];
  const list = status ? all.filter((t) => t.status === status) : all;
  const total = list.reduce((sum, t) => sum + Number(t.amount), 0);

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-6 py-10">
      <h1 className="text-3xl font-extrabold">Order history</h1>
      <div className="flex gap-2">
        {[["", "All"], ["initiated", "In progress"], ["completed", "Completed"]].map(([value, label]) => (
          <Link key={label} href={value ? `/history?status=${value}` : "/history"}
            className={`rounded-full border border-forest px-4 py-1.5 text-sm font-bold ${(status ?? "") === value ? "bg-forest text-cream" : ""}`}>
            {label}
          </Link>
        ))}
      </div>
      <p className="text-sm text-ink/60">{list.length} orders · ₹{total.toLocaleString("en-IN")}</p>
      {!list.length && <p className="rounded-2xl bg-white p-8 text-center text-ink/60">No orders yet.</p>}
      {list.map((t) => (
        <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-5">
          <div>
            <p className="font-bold capitalize">{t.materials?.title}</p>
            <p className="text-sm text-ink/60">
              {t.seller_id === user.id ? "Sold" : "Bought"} · {t.materials?.location} · {new Date(t.created_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
            </p>
          </div>
          <div className="text-right">
            <p className="font-extrabold">₹{Number(t.amount).toLocaleString("en-IN")}</p>
            <Link href={t.status === "completed" ? `/certificate/${t.id}` : "/handover"} className="text-sm font-bold text-green-800">
              {t.status === "completed" ? "Certificate →" : "Handover →"}
            </Link>
          </div>
        </div>
      ))}
    </main>
  );
}