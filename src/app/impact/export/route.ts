import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { buildImpactReportCsv, type CsvTransactionRow } from "@/lib/csv";

type RawExportTx = {
  id: string;
  amount: number;
  status: string;
  created_at: string;
  materials: { title: string; category: string; quantity: number; unit: string } | null;
  impact_records: { estimated_weight_kg: number | null } | Array<{ estimated_weight_kg: number | null }> | null;
};

export async function GET(request: Request) {
  if (!isSupabaseConfigured()) {
    return new Response(buildImpactReportCsv([]), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="reloop-impact-report.csv"',
      },
    });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return Response.redirect(new URL("/login?next=/impact", request.url));

  const { data } = await supabase
    .from("transactions")
    .select(
      "id, amount, status, created_at, materials(title, category, quantity, unit), impact_records(estimated_weight_kg)"
    )
    .order("created_at", { ascending: false });

  const normalized: CsvTransactionRow[] = ((data ?? []) as unknown as RawExportTx[]).map((t) => {
    const rec = Array.isArray(t.impact_records) ? t.impact_records[0] : t.impact_records;
    return {
      id: t.id,
      amount: Number(t.amount),
      status: t.status,
      created_at: t.created_at,
      materials: t.materials,
      estimated_weight_kg: rec?.estimated_weight_kg ?? null,
    };
  });

  const csv = buildImpactReportCsv(normalized);

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="reloop-impact-report.csv"',
    },
  });
}
