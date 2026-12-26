import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

async function reserve(form: FormData) {
  "use server";
  const id = String(form.get("id"));
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.rpc("reserve_material", { p_material: id });
  redirect(`/materials/${id}?${error ? `error=${encodeURIComponent(error.message)}` : "sent=1"}`);
}

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ sent?: string; error?: string }> };

export default async function MaterialDetails({ params, searchParams }: Props) {
  const { id } = await params;
  const { sent, error } = await searchParams;
  const supabase = await createClient();
  const { data: m } = await supabase.from("materials").select("*").eq("id", id).single();
  if (!m) notFound();

  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-6 py-10 md:grid-cols-2">
      {m.image_url && <img src={m.image_url} alt={m.title} className="w-full rounded-2xl object-cover" />}
      <div className="space-y-4">
        <Link href="/marketplace" className="text-sm font-semibold">← Marketplace</Link>
        <h1 className="text-3xl font-extrabold">{m.title}</h1>
        <p className="text-2xl font-bold">₹{m.price} <span className="text-base font-normal">per unit</span></p>
        <p>{m.quantity} {m.unit} · <span className="capitalize">{m.condition}</span> · {m.location}</p>
        <p className="text-ink/70">{m.description}</p>
        {sent ? (
          <p className="rounded-xl bg-sage/30 p-4 font-semibold">Request sent. Waiting for the seller to accept.</p>
        ) : m.status === "available" ? (
          <form action={reserve}>
            <input type="hidden" name="id" value={m.id} />
            <button className="btn">Express interest & reserve</button>
          </form>
        ) : <p className="capitalize">{m.status}</p>}
        {error && <p className="text-red-700">{error}</p>}
      </div>
    </main>
  );
}