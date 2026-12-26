import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Scene from "@/components/Scene";

const ROLES = [
  { role: "seller", word: "Sell", icon: "📦", text: "List your unused construction materials.", points: ["Reach local buyers", "Track every handover", "Get a price suggestion"] },
  { role: "buyer", word: "Buy", icon: "🛒", text: "Find reusable materials near you.", points: ["Browse local listings", "Filter by area and price", "Verify with QR"] },
];

async function choose(form: FormData) {
  "use server";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { error } = await supabase.from("profiles").update({ role: String(form.get("role")) }).eq("id", user.id);
  if (error) throw new Error(error.message);
  redirect("/dashboard");
}

export default async function Choose() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <main className="fixed inset-0 z-50 overflow-auto bg-cream px-6 py-10">
      <Scene />
      <div className="text-center">
        <p className="inline-block rounded-full bg-sage/30 px-4 py-1 text-sm font-semibold">❧ Welcome to ReLoop</p>
        <h1 className="mt-4 text-4xl font-extrabold">What would you like to do <span className="text-green-800">today?</span></h1>
      </div>
      <form action={choose} className="mx-auto mt-8 grid max-w-3xl gap-6 md:grid-cols-2">
        {ROLES.map((r) => (
          <div key={r.role} className="overflow-hidden rounded-3xl bg-white shadow-xl transition hover:-translate-y-1">
            <div className="bg-forest bg-cover bg-center p-6 text-cream" style={{ backgroundImage: "linear-gradient(90deg,rgba(20,36,27,.9),rgba(20,36,27,.3)),url(/auth.png)" }}>
              <p className="mb-6 text-4xl">{r.icon}</p>
              <p className="text-xl font-bold">I want to</p>
              <p className="text-5xl font-extrabold text-sage">{r.word}</p>
            </div>
            <div className="space-y-3 p-6">
              <p>{r.text}</p>
              {r.points.map((p) => <p key={p} className="text-sm">✅ {p}</p>)}
              <button name="role" value={r.role} className="btn w-full">Start {r.word}ing →</button>
            </div>
          </div>
        ))}
      </form>
    </main>
  );
}