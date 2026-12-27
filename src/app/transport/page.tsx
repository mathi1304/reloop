import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import TransportPoolClient, { type SavedPoolRow } from "@/components/TransportPoolClient";
import type { PoolOrderInput } from "@/lib/pooling";

export const dynamic = "force-dynamic";

type RawTx = {
  id: string;
  amount: number;
  status: string;
  pool_id: string | null;
  materials: {
    title: string;
    category: string;
    location: string;
    quantity: number;
    unit: string;
  } | null;
  buyer: { full_name: string } | null;
};

export default async function TransportPage() {
  let liveOrders: PoolOrderInput[] = [];
  let savedPools: SavedPoolRow[] = [];
  let signedIn = false;

  if (isSupabaseConfigured()) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    signedIn = Boolean(user);

    if (user) {
      const [txRes, poolsRes] = await Promise.all([
        supabase
          .from("transactions")
          .select(
            "id, amount, status, pool_id, materials(title, category, location, quantity, unit), buyer:profiles!transactions_buyer_id_fkey(full_name)"
          )
          .eq("status", "initiated")
          .is("pool_id", null)
          .order("created_at", { ascending: false }),
        supabase
          .from("transport_pools")
          .select("id, area, vehicle_cost, status, created_at")
          .order("created_at", { ascending: false })
          .limit(8),
      ]);

      liveOrders = ((txRes.data ?? []) as unknown as RawTx[])
        .filter((t) => Boolean(t.materials))
        .map((t) => ({
          id: t.id,
          title: t.materials!.title,
          category: t.materials!.category,
          location: t.materials!.location,
          quantity: Number(t.materials!.quantity),
          unit: t.materials!.unit,
          amount: Number(t.amount),
          buyerName: t.buyer?.full_name || "Verified Buyer",
          isDemo: false,
        }));

      savedPools = (poolsRes.data ?? []) as SavedPoolRow[];
    }
  }

  return (
    <TransportPoolClient
      liveOrders={liveOrders}
      savedPools={savedPools}
      signedIn={signedIn}
    />
  );
}
