import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { BookOpen, House, Package, Store, Truck, QrCode, ChartColumn, Repeat, LogOut, Users, Recycle, IndianRupee, Clock, Search, MapPin, Plus, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { estimateWeightKg } from "@/lib/pricing";

async function respond(form: FormData) {
  "use server";
  const supabase = await createClient();
  const { error } = await supabase.rpc("respond_reservation", { p_reservation: form.get("id"), p_accept: form.get("accept") === "yes" });
  if (error) {
    redirect(`/dashboard?error=${encodeURIComponent(error.message)}`);
  }
  revalidatePath("/dashboard");
}

async function signOut() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

type Request = { id: string; status: string; buyer_id: string; created_at: string; materials: { title: string; image_url: string | null } | null; buyer: { full_name: string } | null };
type Tx = { amount: number; materials: { category: string; quantity: number; unit: string } | null };

const card = "rounded-2xl border border-ink/5 bg-white p-5 shadow-[0_8px_30px_rgba(20,36,27,0.07)]";
const BADGE: Record<string, string> = { pending: "bg-amber-100 text-amber-800", accepted: "bg-green-100 text-green-800", rejected: "bg-red-100 text-red-800" };

export default async function Dashboard({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error: actionError } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard");

  const { data: profile } = await supabase.from("profiles").select("full_name, role").eq("id", user.id).single();
  const seller = profile?.role === "seller";
  const col = seller ? "seller_id" : "buyer_id";

  const [res, own, market, tx] = await Promise.all([
    supabase.from("reservations").select("id, status, buyer_id, created_at, materials(title, image_url), buyer:profiles!reservations_buyer_id_fkey(full_name)").eq(col, user.id).order("created_at", { ascending: false }),
    supabase.from("materials").select("*").eq("seller_id", user.id).order("created_at", { ascending: false }),
    supabase.from("materials").select("*").eq("status", "available").order("created_at", { ascending: false }).limit(3),
    supabase.from("transactions").select("amount, materials(category, quantity, unit)").eq(col, user.id).eq("status", "completed"),
  ]);
  const requests = (res.data ?? []) as unknown as Request[];
  const listings = own.data ?? [];
  const done = (tx.data ?? []) as unknown as Tx[];
  const kg = Math.round(
    done.reduce(
      (s, t) =>
        s +
        estimateWeightKg(
          t.materials?.category ?? "Other",
          Number(t.materials?.quantity ?? 0),
          t.materials?.unit ?? "pieces"
        ),
      0
    )
  );
  const value = done.reduce((s, t) => s + Number(t.amount), 0);

  const stats = [
    seller ? { Icon: Package, num: listings.length, label: "Total listings" } : { Icon: Package, num: requests.length, label: "My requests" },
    seller ? { Icon: Users, num: new Set(requests.map((r) => r.buyer_id)).size, label: "Interested buyers" } : { Icon: Clock, num: requests.filter((r) => r.status === "pending").length, label: "Pending" },
    { Icon: Recycle, num: `${kg} kg`, label: "Waste diverted (est.)" },
    { Icon: IndianRupee, num: `₹${value.toLocaleString("en-IN")}`, label: seller ? "Value recovered" : "Value bought" },
  ];

  const menu = [
    { Icon: House, label: "Dashboard", href: "/dashboard" },
    ...(seller ? [{ Icon: Package, label: "My Listings", href: "#listings" }] : []),
    { Icon: Store, label: "Marketplace", href: "/marketplace" },
    { Icon: Truck, label: "Transport Pooling", href: "/transport" },
    { Icon: QrCode, label: "QR & Certificates", href: "/handover" },
    { Icon: Clock, label: "Order History", href: "/history" },
    { Icon: BookOpen, label: "How it works", href: "/how-it-works" },
    { Icon: ChartColumn, label: "Analytics", href: "/impact" },
    { Icon: Repeat, label: "Switch Buy/Sell", href: "/choose" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex flex-col overflow-auto bg-[#f6f3ea] text-sm md:flex-row md:overflow-hidden">
      <aside className="flex shrink-0 gap-1 overflow-x-auto bg-gradient-to-b from-forest to-[#0c1710] p-4 text-cream md:w-56 md:flex-col">
        <Link href="/" className="mr-4 px-2 text-2xl font-extrabold md:mb-6">reloop<span className="text-sage">.</span></Link>
        {menu.map(({ Icon, label, href }) => (
          <Link key={label} href={href} className={`flex items-center gap-3 whitespace-nowrap rounded-xl px-3 py-2.5 font-semibold transition ${href === "/dashboard" ? "bg-sage text-forest" : "text-cream/75 hover:bg-cream/10 hover:text-cream"}`}>
            <Icon size={18} />{label}
          </Link>
        ))}
        <form action={signOut} className="md:mt-auto">
          <button className="flex items-center gap-3 whitespace-nowrap px-3 py-2.5 font-semibold text-cream/75"><LogOut size={18} />Log out</button>
        </form>
      </aside>

      <main className="flex-1 space-y-5 p-5 md:overflow-auto">
        <div className="flex items-center justify-between gap-4">
          <form action="/marketplace" className="flex w-full max-w-md items-center gap-2 rounded-full border border-ink/10 bg-white px-4 py-2.5">
            <Search size={16} className="text-ink/40" />
            <input name="q" placeholder="Search materials in Coimbatore..." className="w-full bg-transparent outline-none" />
          </form>
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-full bg-forest font-bold uppercase text-cream">{profile?.full_name?.[0]}</span>
            <p className="font-bold capitalize leading-tight">{profile?.full_name}<br /><span className="text-xs font-normal text-ink/50">{profile?.role}</span></p>
          </div>
        </div>

        {actionError && (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {actionError}
          </p>
        )}

        <section
          className="relative flex flex-wrap items-center justify-between gap-4 overflow-hidden rounded-3xl bg-forest p-8 text-cream"
          style={{
            backgroundImage:
              "radial-gradient(circle at 85% 20%, rgba(155, 196, 128, 0.25), transparent 50%), linear-gradient(90deg, #14241b 35%, #1d3527 100%)",
          }}
        >
          <svg aria-hidden viewBox="0 0 300 100" className="absolute bottom-0 right-0 h-full fill-sage opacity-20">
            {[40, 70, 55, 90, 65, 80].map((h, i) => <rect key={i} x={i * 50} y={100 - h} width="36" height={h} rx="3" />)}
          </svg>
          <div className="relative">
            <h1 className="text-3xl font-extrabold">Welcome back, <span className="capitalize text-sage">{profile?.full_name}</span></h1>
            <p className="mt-1 text-cream/70">Let&apos;s give construction materials a second life.</p>
          </div>
          <Link href={seller ? "/materials/new" : "/marketplace"} className="relative flex items-center gap-2 rounded-full bg-cream px-5 py-2.5 font-bold text-forest">
            {seller ? <><Plus size={16} />Add material</> : <>Browse materials<ArrowRight size={16} /></>}
          </Link>
        </section>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {stats.map(({ Icon, num, label }) => (
            <div key={label} className={`${card} flex items-center gap-4`}>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-sage/25 text-forest"><Icon size={20} /></span>
              <div><p className="text-2xl font-extrabold">{num}</p><p className="text-xs text-ink/50">{label}</p></div>
            </div>
          ))}
        </div>

        <section className="rounded-3xl bg-forest p-5 text-cream">
          <div className="mb-4 flex justify-between"><h2 className="text-lg font-extrabold">Fresh in the marketplace</h2><Link href="/marketplace" className="text-sage">View all →</Link></div>
          {!market.data?.length && <p className="text-cream/60">No materials available yet.</p>}
          <div className="grid gap-4 sm:grid-cols-3">
            {market.data?.map((m) => (
              <Link key={m.id} href={`/materials/${m.id}`} className="overflow-hidden rounded-2xl bg-cream text-ink transition hover:-translate-y-1">
                {m.image_url && <img src={m.image_url} alt="" className="h-36 w-full object-cover" />}
                <div className="p-3">
                  <p className="font-bold capitalize">{m.title}</p>
                  <p className="font-extrabold text-green-800">₹{m.price} <span className="font-normal text-ink/50">· {m.quantity} {m.unit}</span></p>
                  <p className="flex items-center gap-1 text-xs text-ink/50"><MapPin size={12} />{m.location}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>

        <div className="grid items-start gap-5 lg:grid-cols-2">
          <section className={card}>
            <h2 className="mb-3 text-lg font-extrabold">{seller ? "Buyer requests" : "My requests"}</h2>
            {!requests.length && <p className="text-ink/50">No requests yet.</p>}
            {requests.slice(0, 4).map((r) => (
              <div key={r.id} className="flex items-center gap-3 border-t border-ink/5 py-3">
                {r.materials?.image_url && <img src={r.materials.image_url} alt="" className="h-12 w-12 rounded-xl object-cover" />}
                <div className="flex-1"><p className="font-bold capitalize">{r.materials?.title}</p>{seller && <p className="text-xs text-ink/50">{r.buyer?.full_name}</p>}</div>
                {seller && r.status === "pending" ? (
                  <form action={respond} className="flex gap-1">
                    <input type="hidden" name="id" value={r.id} />
                    <button name="accept" value="yes" className="rounded-full bg-forest px-3 py-1.5 text-xs font-bold text-cream">Accept</button>
                    <button name="accept" value="no" className="px-2 text-xs font-bold">Reject</button>
                  </form>
                ) : <span className={`rounded-full px-3 py-1 text-xs font-bold capitalize ${BADGE[r.status]}`}>{r.status}</span>}
              </div>
            ))}
          </section>

          {seller ? (
            <section id="listings" className={card}>
              <h2 className="mb-3 text-lg font-extrabold">Your listings</h2>
              {!listings.length && <p className="text-ink/50">No listings yet.</p>}
              {listings.slice(0, 4).map((m) => (
                <Link key={m.id} href={`/materials/${m.id}`} className="flex items-center gap-3 border-t border-ink/5 py-3">
                  {m.image_url && <img src={m.image_url} alt="" className="h-12 w-12 rounded-xl object-cover" />}
                  <div className="flex-1"><p className="font-bold capitalize">{m.title}</p><p className="text-xs text-ink/50">{m.quantity} {m.unit} · ₹{m.price}</p></div>
                  <span className="text-xs font-bold capitalize text-green-800">{m.status}</span>
                </Link>
              ))}
            </section>
          ) : (
            <section className={card}>
              <h2 className="text-lg font-extrabold">Transport pooling</h2>
              <p className="mb-4 text-ink/50">Cluster nearby Coimbatore orders onto one Tata Ace or Bolero trip and split costs fairly by weight.</p>
              <Link href="/transport" className="btn">Plan pooling →</Link>
            </section>
          )}
        </div>
      </main>
    </div>
  );
}