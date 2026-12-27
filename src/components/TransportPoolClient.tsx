"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Truck,
  MapPin,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  Fuel,
  IndianRupee,
  Leaf,
  Route,
} from "lucide-react";
import {
  clusterOrdersIntoPools,
  evaluatePoolSelection,
  SAMPLE_COIMBATORE_ORDERS,
  VEHICLES,
  type PoolOrderInput,
  type VehicleId,
} from "@/lib/pooling";
import CoimbatoreRouteMap from "@/components/CoimbatoreRouteMap";
import AlgorithmExplainerModal from "@/components/AlgorithmExplainerModal";

export interface SavedPoolRow {
  id: string;
  area: string;
  vehicle_cost: number;
  status: string;
  created_at: string;
}

interface Props {
  liveOrders: PoolOrderInput[];
  savedPools: SavedPoolRow[];
  signedIn: boolean;
}

export default function TransportPoolClient({ liveOrders, savedPools, signedIn }: Props) {
  const router = useRouter();
  const hasLive = liveOrders.length > 0;
  const [useDemo, setUseDemo] = useState(!hasLive);
  const [vehicleId, setVehicleId] = useState<VehicleId>("tata_ace");
  const [routeToRecyclingHub, setRouteToRecyclingHub] = useState(false);

  const activeOrders = useDemo ? SAMPLE_COIMBATORE_ORDERS : liveOrders;

  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    activeOrders.slice(0, Math.min(3, activeOrders.length)).map((o) => o.id)
  );
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [pools, setPools] = useState<SavedPoolRow[]>(savedPools);

  const selectedOrders = useMemo(
    () => activeOrders.filter((o) => selectedIds.includes(o.id)),
    [activeOrders, selectedIds]
  );

  const evaluation = useMemo(
    () => evaluatePoolSelection(selectedOrders, vehicleId, { routeToRecyclingHub }),
    [selectedOrders, vehicleId, routeToRecyclingHub]
  );

  const shareById = useMemo(() => {
    const map = new Map<string, (typeof evaluation.orderedStops)[number]>();
    for (const s of evaluation.orderedStops) map.set(s.id, s);
    return map;
  }, [evaluation]);

  function switchMode(demo: boolean) {
    setUseDemo(demo);
    const nextList = demo ? SAMPLE_COIMBATORE_ORDERS : liveOrders;
    setSelectedIds(nextList.slice(0, Math.min(3, nextList.length)).map((o) => o.id));
    setMessage(null);
  }

  function toggleOrder(id: string) {
    setMessage(null);
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function autoClusterBest() {
    const clusters = clusterOrdersIntoPools(activeOrders, vehicleId, { routeToRecyclingHub });
    if (clusters.length > 0) {
      setSelectedIds(clusters[0].orderedStops.map((s) => s.id));
      setMessage({
        kind: "ok",
        text: `Auto-clustered ${clusters[0].orderedStops.length} nearby Coimbatore stops (${clusters[0].combinedWeightKg} kg, ${clusters[0].utilizationPct}% truck fill).`,
      });
    }
  }

  async function savePool() {
    if (useDemo) return;
    if (selectedOrders.length === 0) {
      setMessage({ kind: "err", text: "Select at least one active order first." });
      return;
    }
    if (evaluation.overCapacity) {
      setMessage({
        kind: "err",
        text: "Selected load exceeds vehicle capacity. Switch to Bolero or uncheck an order.",
      });
      return;
    }

    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/pool", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vehicleId,
          transactionIds: selectedOrders.map((o) => o.id),
          customArea: evaluation.routeAreaSummary,
          routeToRecyclingHub,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessage({ kind: "err", text: data.error || "Could not save transport pool." });
        return;
      }

      const newPool: SavedPoolRow = {
        id: data.poolId,
        area: evaluation.routeAreaSummary,
        vehicle_cost: evaluation.vehicleCostInr,
        status: "open",
        created_at: new Date().toISOString(),
      };
      setPools((prev) => [newPool, ...prev]);
      setSelectedIds([]);
      setMessage({
        kind: "ok",
        text:
          data.note ||
          `Pool created (${evaluation.routeAreaSummary}) & linked to ${data.linkedTransactions} transaction(s)!`,
      });
      router.refresh();
    } catch {
      setMessage({ kind: "err", text: "Network error while saving transport pool." });
    } finally {
      setSaving(false);
    }
  }

  const barPct = Math.min(100, evaluation.utilizationPct);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                useDemo ? "bg-amber-100 text-amber-900" : "bg-sage/40 text-forest"
              }`}
            >
              <Truck size={14} />
              {useDemo ? "COIMBATORE SIMULATOR" : `LIVE ORDERS (${liveOrders.length})`}
            </span>
            {hasLive && (
              <button
                type="button"
                onClick={() => switchMode(!useDemo)}
                className="rounded-full border border-ink/15 bg-white px-3 py-1 text-xs font-semibold hover:border-forest"
              >
                {useDemo ? `Switch to Live (${liveOrders.length})` : "Preview Simulator"}
              </button>
            )}
            <AlgorithmExplainerModal buttonLabel="How Pooling Math Works" />
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight">Transport Pooling</h1>
          <p className="max-w-2xl text-sm text-ink/70">
            Cluster nearby Coimbatore pickups onto a single Tata Ace or Bolero trip. Cost splits
            fairly by weight while drivers earn higher net profit per route.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["tata_ace", "bolero", "eicher"] as VehicleId[]).map((vid) => {
            const spec = VEHICLES[vid];
            const active = vehicleId === vid;
            return (
              <button
                key={vid}
                type="button"
                onClick={() => setVehicleId(vid)}
                className={`rounded-2xl border px-3.5 py-2 text-left text-xs transition sm:text-sm ${
                  active
                    ? "border-forest bg-forest text-cream shadow-md"
                    : "border-ink/15 bg-white text-ink hover:border-forest"
                }`}
              >
                <p className="font-bold">{spec.name}</p>
                <p className={`text-[11px] ${active ? "text-sage" : "text-ink/55"}`}>
                  Base ₹{spec.baseFareInr} · ₹{spec.ratePerKmInr}/km
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {!hasLive && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-950">
          <p>
            {signedIn
              ? "You have no unpooled active transactions yet — showing Coimbatore simulator orders. Accept a reservation to pool real orders."
              : "Sign in and accept a reservation to save live pools to Supabase. Exploring Coimbatore simulator below."}
          </p>
          <Link
            href={signedIn ? "/marketplace" : "/login?next=/transport"}
            className="rounded-full bg-forest px-4 py-1.5 text-xs font-bold text-cream"
          >
            {signedIn ? "Browse Marketplace →" : "Sign In →"}
          </Link>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: selectable orders & interactive route map */}
        <section className="space-y-4 lg:col-span-7">
          <CoimbatoreRouteMap
            orderedStops={evaluation.orderedStops}
            totalRouteKm={evaluation.totalRouteKm}
            vehicleName={evaluation.vehicle.name}
            routeToRecyclingHub={routeToRecyclingHub}
          />

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-xs font-semibold text-amber-950">
            <span className="flex items-center gap-2.5">
              <input
                type="checkbox"
                checked={routeToRecyclingHub}
                onChange={(e) => setRouteToRecyclingHub(e.target.checked)}
                className="h-4 w-4 accent-forest"
              />
              <span>
                <b>Milk-Run Drop-off: Route to Pollachi Road C&amp;D Recycling Plant</b> (adds final
                gold leg + authorized scrap/aggregate intake payout)
              </span>
            </span>
            {routeToRecyclingHub && evaluation.recyclerScrapPayoutInr > 0 && (
              <span className="shrink-0 rounded-full bg-forest px-2.5 py-1 text-[11px] font-bold text-sage">
                +₹{evaluation.recyclerScrapPayoutInr} payout
              </span>
            )}
          </label>

          {evaluation.hasMixedFinishWarning && (
            <p className="flex items-center gap-2 rounded-2xl border border-forest/15 bg-white px-4 py-2.5 text-xs text-ink/75">
              <AlertTriangle size={14} className="shrink-0 text-amber-700" />
              <span>
                <b>FINISH Material Guardrail:</b> Selected trip carries multiple FINISH lots (e.g.
                tiles/doors). Keep pallets tagged separately on truck to prevent shade/spec mixing.
              </span>
            </p>
          )}

          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold">
              {useDemo ? "Nearby Coimbatore Orders (Sample)" : "Your Eligible Active Transactions"}
            </h2>
            <button
              type="button"
              onClick={autoClusterBest}
              className="inline-flex items-center gap-1.5 rounded-full bg-sage/35 px-3.5 py-1.5 text-xs font-bold text-forest hover:bg-sage/55"
            >
              <Sparkles size={14} />
              Auto-cluster optimal route
            </button>
          </div>

          {activeOrders.map((order) => {
            const checked = selectedIds.includes(order.id);
            const share = shareById.get(order.id);
            return (
              <label
                key={order.id}
                className={`flex cursor-pointer items-center gap-4 rounded-2xl border p-4 transition ${
                  checked
                    ? "border-forest bg-white shadow-sm ring-1 ring-forest/15"
                    : "border-ink/10 bg-white/75 hover:bg-white"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleOrder(order.id)}
                  className="h-5 w-5 accent-forest"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold capitalize">{order.title}</p>
                    <span className="rounded-full bg-cream px-2 py-0.5 text-[11px] font-semibold text-forest">
                      {order.category}
                    </span>
                    {share && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          share.materialClass === "FINISH"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-sage/35 text-forest"
                        }`}
                      >
                        {share.materialClass === "FINISH" ? "FINISH" : "BULK"}
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-ink/60">
                    <span className="inline-flex items-center gap-1">
                      <MapPin size={12} />
                      {order.location}
                    </span>
                    <span>·</span>
                    <span>
                      {order.quantity} {order.unit}
                    </span>
                    {order.buyerName && (
                      <>
                        <span>·</span>
                        <span>{order.buyerName}</span>
                      </>
                    )}
                  </p>
                </div>

                {checked && share ? (
                  <div className="text-right">
                    <p className="text-base font-extrabold text-forest">
                      ₹{share.shareInr.toLocaleString("en-IN")}
                    </p>
                    <p className="text-[11px] text-green-800">
                      {share.weightKg} kg · saves {share.savingsPct}%
                    </p>
                  </div>
                ) : (
                  <p className="text-xs font-semibold text-ink/45">Tap to include</p>
                )}
              </label>
            );
          })}
        </section>

        {/* Right: live route economics & save panel */}
        <aside className="space-y-4 lg:col-span-5">
          <div className="space-y-5 rounded-3xl bg-forest p-6 text-cream shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-sage">
                  Pooled Route Economics
                </p>
                <h2 className="mt-1 text-xl font-extrabold">{evaluation.vehicle.name}</h2>
              </div>
              <span className="rounded-full bg-cream/10 px-3 py-1 text-xs font-bold text-sage">
                {evaluation.orderedStops.length} stop
                {evaluation.orderedStops.length === 1 ? "" : "s"} · {evaluation.totalRouteKm} km
              </span>
            </div>

            {/* Capacity bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span>Payload utilization</span>
                <span className={evaluation.overCapacity ? "text-red-300" : "text-sage"}>
                  {evaluation.combinedWeightKg} / {evaluation.vehicle.capacityKg} kg (
                  {evaluation.utilizationPct}%)
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-cream/15">
                <div
                  className={`h-full rounded-full transition-all ${
                    evaluation.overCapacity
                      ? "bg-red-400"
                      : evaluation.utilizationPct >= 75
                        ? "bg-sage"
                        : "bg-cream"
                  }`}
                  style={{ width: `${barPct}%` }}
                />
              </div>
              {evaluation.overCapacity && (
                <p className="flex items-center gap-1.5 text-xs text-red-200">
                  <AlertTriangle size={14} />
                  Exceeds truck limit! Switch to Bolero (1,500 kg) or unselect an order.
                </p>
              )}
            </div>

            {/* Route sequence */}
            {evaluation.orderedStops.length > 0 && (
              <div className="rounded-2xl bg-cream/10 p-3.5 text-xs">
                <p className="mb-1.5 flex items-center gap-1.5 font-bold text-sage">
                  <Route size={14} />
                  Optimized Coimbatore Pickup Sequence
                </p>
                <p className="font-semibold text-cream">{evaluation.routeAreaSummary}</p>
              </div>
            )}

            {/* Financial & CO2 breakdown */}
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-cream/10 p-3.5">
                <p className="flex items-center gap-1 text-[11px] text-cream/70">
                  <IndianRupee size={12} /> Total Vehicle Quote
                </p>
                <p className="mt-1 text-2xl font-extrabold">
                  ₹{evaluation.vehicleCostInr.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="rounded-2xl bg-sage/20 p-3.5">
                <p className="flex items-center gap-1 text-[11px] text-sage">
                  <Truck size={12} /> Driver Net Profit
                </p>
                <p className="mt-1 text-2xl font-extrabold text-sage">
                  ₹{evaluation.driverNetProfitInr.toLocaleString("en-IN")}
                </p>
                {evaluation.recyclerScrapPayoutInr > 0 && (
                  <p className="text-[10px] text-cream/75">
                    incl. ₹{evaluation.recyclerScrapPayoutInr} C&amp;D plant payout
                  </p>
                )}
              </div>
              <div className="rounded-2xl bg-cream/10 p-3.5">
                <p className="flex items-center gap-1 text-[11px] text-cream/70">
                  <Fuel size={12} /> Est. Fuel Cost
                </p>
                <p className="mt-1 text-lg font-bold">
                  ₹{evaluation.fuelCostInr.toLocaleString("en-IN")}
                </p>
              </div>
              <div className="rounded-2xl bg-cream/10 p-3.5">
                <p className="flex items-center gap-1 text-[11px] text-cream/70">
                  <Leaf size={12} /> Buyers Save vs. Solo
                </p>
                <p className="mt-1 text-lg font-bold text-sage">
                  ₹{evaluation.totalBuyerSavingsInr.toLocaleString("en-IN")}
                </p>
                <p className="text-[10px] text-cream/65">
                  +{evaluation.co2SavedVsSoloTripsKg} kg CO₂ avoided
                </p>
              </div>
            </div>

            {message && (
              <div
                className={`flex items-start gap-2 rounded-2xl p-3 text-xs font-semibold ${
                  message.kind === "ok"
                    ? "bg-sage/25 text-cream"
                    : "bg-red-500/25 text-red-100"
                }`}
              >
                {message.kind === "ok" ? (
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-sage" />
                ) : (
                  <AlertTriangle size={16} className="mt-0.5 shrink-0 text-red-200" />
                )}
                <span>{message.text}</span>
              </div>
            )}

            {!useDemo ? (
              <button
                type="button"
                onClick={savePool}
                disabled={saving || evaluation.overCapacity || selectedOrders.length === 0}
                className="w-full rounded-full bg-sage px-5 py-3 text-sm font-extrabold text-forest transition hover:brightness-105 disabled:opacity-50"
              >
                {saving
                  ? "Saving transport pool..."
                  : `Confirm & Save Pool (${selectedOrders.length} orders)`}
              </button>
            ) : (
              <p className="text-center text-xs text-cream/65">
                Simulator mode — accept a listing reservation to save live pools to Supabase.
              </p>
            )}
          </div>

          {/* Saved pools from Supabase */}
          <div className="rounded-3xl border border-ink/10 bg-white p-5">
            <h3 className="text-sm font-extrabold uppercase tracking-wide text-forest">
              Active Saved Pools ({pools.length})
            </h3>
            {pools.length === 0 ? (
              <p className="mt-2 text-xs text-ink/55">
                No pools saved in Supabase yet. Select live orders and confirm to publish a route.
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {pools.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-2xl bg-cream/60 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-ink">{p.area}</p>
                      <p className="text-ink/55">
                        {new Date(p.created_at).toLocaleDateString("en-IN", {
                          timeZone: "Asia/Kolkata",
                        })}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-extrabold text-forest">
                        ₹{Number(p.vehicle_cost).toLocaleString("en-IN")}
                      </p>
                      <span className="rounded-full bg-sage/35 px-2 py-0.5 text-[10px] font-bold uppercase text-forest">
                        {p.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
