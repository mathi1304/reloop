import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

type Tx = {
  id: string; amount: number; status: string;
  materials: { title: string; quantity: number; unit: string } | null;
  impact_records: { created_at: string } | { created_at: string }[] | null;
};

export default async function Certificate({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("transactions")
    .select("id, amount, status, materials(title, quantity, unit), impact_records(created_at)")
    .eq("id", id).single();
  const t = data as unknown as Tx | null;
  if (!t || t.status !== "completed") notFound();
  const record = Array.isArray(t.impact_records) ? t.impact_records[0] : t.impact_records;

  return (
    <main className="mx-auto my-10 max-w-2xl rounded-3xl border-4 border-sage bg-white p-10 text-center">
      <style>{`@media print { header { display: none } }`}</style>
      <p className="text-2xl font-extrabold">reloop.</p>
      <h1 className="mt-4 text-3xl font-extrabold">Material Handover Certificate</h1>
      <p className="mt-6 text-xl font-bold capitalize">{t.materials?.title}</p>
      <p>{t.materials?.quantity} {t.materials?.unit} · ₹{t.amount}</p>
      {record && <p className="mt-4">Verified on {new Date(record.created_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}</p>}
      <p className="mt-2 text-xs text-ink/60">ID: {t.id}</p>
      <p className="mt-6 text-sm print:hidden">Press Ctrl+P to save as PDF.</p>
    </main>
  );
}