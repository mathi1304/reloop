import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function respond(form: FormData) {
  "use server";
  const supabase = await createClient();
  const { error } = await supabase.rpc("respond_reservation", {
    p_reservation: form.get("id"),
    p_accept: form.get("accept") === "yes",
  });
  if (error) throw new Error(error.message);
  revalidatePath("/dashboard");
}

type Material = { id: string; title: string; image_url: string | null; price: number; quantity: number; unit: string; location: string; status: string };
type Request = { id: string; status: string; materials: Material | null; buyer: { full_name: string } | null };

const steps = ["Requested", "Accepted", "Handed over"];

function Grid({ items }: { items: Material[] }) {
  return (
    <div className="grid gap-5 sm:grid-cols-3">
      {items.map((m) => (
        <Link key={m.id} href={`/materials/${m.id}`} className="group overflow-hidden rounded-3xl bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
          {m.image_url && <img src={m.image_url} alt={m.title} className="h-44 w-full object-cover transition duration-500 group-hover:scale-105" />}
          <div className="relative bg-white p-4">
            <h3 className="font-bold capitalize">{m.title}</h3>
            <p className="font-extrabold text-green-800">₹{m.price} <span className="text-sm font-normal text-ink/60">· {m.quantity} {m.unit}</span></p>
            <p className="text-sm text-ink/60">⌖ {m.location} · <span className="capitalize">{m.status}</span></p>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).single();
  const seller = profile?.role === "seller";

  const { data } = await supabase.from("reservations")
    .select("id, status, materials(id, title, image_url, price, quantity, unit, location, status), buyer:profiles!reservations_buyer_id_fkey(full_name)")
    .eq(seller ? "seller_id" : "buyer_id", user.id)
    .order("created_at", { ascending: false });
  const requests = (data ?? []) as unknown as Request[];

  const base = supabase.from("materials").select("*").order("created_at", { ascending: false });
  const { data: items } = await (seller ? base.eq("seller_id", user.id) : base.eq("status", "available").limit(3));
  const materials = (items ?? []) as Material[];

  const stats = [
    seller ? ["▦", "My listings", materials.length] : ["▦", "My requests", requests.length],
    ["◷", "Pending", requests.filter((r) => r.status === "pending").length],
    ["✓", "Accepted", requests.filter((r) => r.status === "accepted").length],
  ];

  return (
    <main className="pb-16">
      <section className="relative bg-forest bg-cover bg-center px-6 pb-24 pt-12 text-cream" style={{ backgroundImage: "linear-gradient(90deg,#14241b 40%,rgba(20,36,27,.5)), url(/hero.png)" }}>
        <div className="mx-auto flex max-w-5xl flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-sage">{profile?.role} dashboard</p>
            <h1 className="text-4xl font-extrabold md:text-5xl">Hi, <em className="capitalize text-sage">{profile?.full_name}</em></h1>
            <p className="mt-2 text-cream/70">{seller ? "Turn your leftovers into value." : "Find materials with a second life."}</p>
          </div>
          <Link href={seller ? "/materials/new" : "/marketplace"} className="rounded-full bg-cream px-6 py-3 font-semibold text-forest">
            {seller ? "+ Add material" : "Browse marketplace →"}
          </Link>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-10 px-6">
        <div className="relative -mt-12 grid gap-4 sm:grid-cols-3">
          {stats.map(([icon, label, value]) => (
            <div key={label} className="flex items-center gap-4 rounded-3xl bg-white p-6 shadow-lg">
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-sage/30 text-xl">{icon}</span>
              <div><p className="text-3xl font-extrabold">{value}</p><p className="text-sm text-ink/60">{label}</p></div>
            </div>
          ))}
        </div>

        <section>
          <h2 className="mb-4 text-2xl font-extrabold">{seller ? "Buyer requests" : "My requests"}</h2>
          {!requests.length && <p className="rounded-3xl bg-white p-8 text-center text-ink/60">No requests yet.</p>}
          {requests.map((r) => {
            const done = r.status === "accepted" ? (r.materials?.status === "sold" ? 3 : 2) : 1;
            return (
              <div key={r.id} className="mb-4 rounded-3xl bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4">
                    {r.materials?.image_url && <img src={r.materials.image_url} alt="" className="h-20 w-20 rounded-2xl object-cover" />}
                    <div>
                      <p className="text-lg font-bold capitalize">{r.materials?.title}</p>
                      <p className="text-sm text-ink/60">{seller ? `Requested by ${r.buyer?.full_name}` : `₹${r.materials?.price} each · ${r.materials?.quantity} ${r.materials?.unit}`}</p>
                    </div>
                  </div>
                  {seller && r.status === "pending" ? (
                    <form action={respond} className="flex gap-2">
                      <input type="hidden" name="id" value={r.id} />
                      <button name="accept" value="yes" className="btn">Accept</button>
                      <button name="accept" value="no" className="px-3 font-semibold">Reject</button>
                    </form>
                  ) : <span className="rounded-full bg-sage/30 px-4 py-1 text-sm font-semibold capitalize">{r.status}</span>}
                </div>
                {r.status !== "rejected" && (
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    {steps.map((s, i) => (
                      <div key={s}>
                        <div className={`h-1.5 rounded-full ${i < done ? "bg-sage" : "bg-ink/10"}`} />
                        <p className={`mt-1 text-xs ${i < done ? "font-semibold" : "text-ink/40"}`}>{s}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </section>

        <section>
          <h2 className="mb-4 text-2xl font-extrabold">{seller ? "My listings" : "Fresh on ReLoop"}</h2>
          {materials.length ? <Grid items={materials} /> : <p className="text-ink/60">Nothing here yet.</p>}
        </section>
      </div>
    </main>
  );
}