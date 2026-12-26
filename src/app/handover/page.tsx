import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import QRCode from "qrcode";
import { createClient } from "@/lib/supabase/server";

type Tx = {
  id: string; seller_id: string; amount: number; status: string;
  materials: { title: string } | null;
  handovers: { reference: string; code: string } | null;
};

export default async function Handover() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data } = await supabase.from("transactions")
    .select("id, seller_id, amount, status, materials(title), handovers(reference, code)")
    .order("created_at", { ascending: false });

  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;

  const list = await Promise.all(((data ?? []) as unknown as Tx[]).map(async (t) => ({
    ...t,
    qr: t.seller_id === user.id && t.handovers && t.status !== "completed"
      ? await QRCode.toDataURL(`${origin}/handover/verify?ref=${t.handovers.reference}&code=${t.handovers.code}`)
      : null,
  })));

  return (
    <main className="mx-auto max-w-3xl space-y-4 px-6 py-10">
      <h1 className="text-3xl font-extrabold">Handovers</h1>
      {!list.length && <p className="text-ink/60">No transactions yet.</p>}
      {list.map((t) => (
        <div key={t.id} className="space-y-3 rounded-3xl bg-white p-6">
          <p className="text-lg font-bold capitalize">{t.materials?.title} · ₹{t.amount}</p>
          {t.status === "completed" ? (
            <p className="font-semibold text-green-800">✓ <Link href={`/certificate/${t.id}`} className="font-semibold text-green-800">✓ Handover verified · View certificate →</Link></p>
          ) : t.qr && t.handovers ? (
            <>
              <img src={t.qr} alt="Handover QR code" className="h-48 w-48" />
              <p>Reference: <b>{t.handovers.reference}</b> · Code: <b>{t.handovers.code}</b></p>
              <p className="text-sm text-ink/60">Show this to the buyer when handing over.</p>
            </>
          ) : (
            <Link href="/handover/verify" className="btn">Verify receipt</Link>
          )}
        </div>
      ))}
    </main>
  );
}