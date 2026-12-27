import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  clusterOrdersIntoPools,
  evaluatePoolSelection,
  SAMPLE_COIMBATORE_ORDERS,
  type PoolOrderInput,
  type VehicleId,
} from "@/lib/pooling";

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

function parseVehicle(v: string | null | undefined): VehicleId {
  if (v === "bolero") return "bolero";
  if (v === "eicher") return "eicher";
  return "tata_ace";
}

export async function GET(request: NextRequest) {
  const vehicleId = parseVehicle(request.nextUrl.searchParams.get("vehicle"));
  const routeToRecyclingHub = request.nextUrl.searchParams.get("hub") === "1";
  const forceDemo = request.nextUrl.searchParams.get("demo") === "1";

  if (!isSupabaseConfigured() || forceDemo) {
    return NextResponse.json({
      mode: "demo",
      orders: SAMPLE_COIMBATORE_ORDERS,
      clusters: clusterOrdersIntoPools(SAMPLE_COIMBATORE_ORDERS, vehicleId, {
        routeToRecyclingHub,
      }),
      savedPools: [],
    });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({
      mode: "demo",
      orders: SAMPLE_COIMBATORE_ORDERS,
      clusters: clusterOrdersIntoPools(SAMPLE_COIMBATORE_ORDERS, vehicleId, {
        routeToRecyclingHub,
      }),
      savedPools: [],
    });
  }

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
      .limit(10),
  ]);

  if (txRes.error) {
    return NextResponse.json({ error: txRes.error.message }, { status: 500 });
  }

  const liveOrders: PoolOrderInput[] = ((txRes.data ?? []) as unknown as RawTx[])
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

  const ordersToCluster = liveOrders.length > 0 ? liveOrders : SAMPLE_COIMBATORE_ORDERS;

  return NextResponse.json({
    mode: liveOrders.length > 0 ? "live" : "demo_fallback",
    liveCount: liveOrders.length,
    orders: liveOrders,
    clusters: clusterOrdersIntoPools(ordersToCluster, vehicleId, { routeToRecyclingHub }),
    savedPools: poolsRes.data ?? [],
  });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Sign in to save a transport pool." }, { status: 401 });
  }

  let body: {
    vehicleId?: string;
    transactionIds?: string[];
    customArea?: string;
    routeToRecyclingHub?: boolean;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const vehicleId = parseVehicle(body.vehicleId);
  const transactionIds = Array.isArray(body.transactionIds)
    ? body.transactionIds.filter((id): id is string => typeof id === "string" && id.trim().length > 0)
    : [];

  if (transactionIds.length === 0) {
    return NextResponse.json(
      { error: "Select at least one live transaction to pool." },
      { status: 400 }
    );
  }

  // Fetch the selected transactions (RLS scopes automatically to caller's transactions)
  const { data: txData, error: txErr } = await supabase
    .from("transactions")
    .select(
      "id, amount, status, pool_id, materials(title, category, location, quantity, unit), buyer:profiles!transactions_buyer_id_fkey(full_name)"
    )
    .in("id", transactionIds)
    .eq("status", "initiated")
    .is("pool_id", null);

  if (txErr) {
    return NextResponse.json({ error: txErr.message }, { status: 500 });
  }

  const orders: PoolOrderInput[] = ((txData ?? []) as unknown as RawTx[])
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
    }));

  if (orders.length === 0) {
    return NextResponse.json(
      { error: "None of the selected transactions are eligible (must be unpooled and active)." },
      { status: 409 }
    );
  }

  const evaluation = evaluatePoolSelection(orders, vehicleId, {
    routeToRecyclingHub: Boolean(body.routeToRecyclingHub),
  });
  if (evaluation.overCapacity) {
    return NextResponse.json(
      {
        error: `Combined weight (${evaluation.combinedWeightKg} kg) exceeds ${evaluation.vehicle.name} payload (${evaluation.vehicle.capacityKg} kg). Switch to Bolero or split stops.`,
      },
      { status: 422 }
    );
  }

  const area = (body.customArea?.trim() || evaluation.routeAreaSummary).slice(0, 120);

  // Prefer transactional RPC (links transactions.pool_id cleanly under RLS)
  const rpcRes = await supabase.rpc("create_transport_pool", {
    p_area: area,
    p_vehicle_cost: evaluation.vehicleCostInr,
    p_transaction_ids: orders.map((o) => o.id),
  });

  if (!rpcRes.error && rpcRes.data) {
    return NextResponse.json(
      {
        poolId: rpcRes.data,
        linkedTransactions: orders.length,
        linkedViaRpc: true,
        evaluation,
      },
      { status: 201 }
    );
  }

  // Graceful fallback if supabase/pooling_and_security.sql hasn't been executed yet
  const isMissingRpc =
    rpcRes.error?.code === "PGRST202" ||
    /create_transport_pool/i.test(rpcRes.error?.message ?? "");

  if (!isMissingRpc) {
    return NextResponse.json(
      { error: rpcRes.error?.message || "Failed to create transport pool." },
      { status: 400 }
    );
  }

  const fallbackInsert = await supabase
    .from("transport_pools")
    .insert({
      area,
      vehicle_cost: evaluation.vehicleCostInr,
    })
    .select("id")
    .single();

  if (fallbackInsert.error) {
    return NextResponse.json({ error: fallbackInsert.error.message }, { status: 500 });
  }

  return NextResponse.json(
    {
      poolId: fallbackInsert.data.id,
      linkedTransactions: 0,
      linkedViaRpc: false,
      note: "Pool saved! Run supabase/pooling_and_security.sql to also auto-link transactions.pool_id.",
      evaluation,
    },
    { status: 201 }
  );
}
