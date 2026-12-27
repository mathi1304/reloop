import { createClient } from "@/lib/supabase/server";

type Tx = { id: string; amount: number; status: string; created_at: string; materials: { title: string; quantity: number; unit: string } | null };

const cell = (value: unknown) => {
  const text = String(value ?? "").replace(/^[=+\-@]/, "'$&");
  return `"${text.replace(/"/g, '""')}"`;
};

export async function GET(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.redirect(new URL("/login", request.url));

  const { data } = await supabase.from("transactions")
    .select("id, amount, status, created_at, materials(title, quantity, unit)")
    .order("created_at", { ascending: false });

  const rows = ((data ?? []) as unknown as Tx[]).map((t) =>
    [t.id, t.materials?.title, t.materials?.quantity, t.materials?.unit, t.amount, t.status, t.created_at].map(cell).join(","));
  const csv = ["Order ID,Material,Quantity,Unit,Amount,Status,Date", ...rows].join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="reloop-report.csv"',
    },
  });
}