import { findLocality, roadDistanceKm } from "./coimbatore";
import { estimateWeightKg } from "./pricing";

export type VehicleId = "tata_ace" | "bolero";

export interface VehicleSpec {
  id: VehicleId;
  name: string;
  capacityKg: number;
  baseFareInr: number;
  ratePerKmInr: number;
  fuelCostPerKmInr: number;
  soloMinTripInr: number;
  maintenanceBufferInr: number;
}

export const VEHICLES: Record<VehicleId, VehicleSpec> = {
  tata_ace: {
    id: "tata_ace",
    name: "Tata Ace (1,000 kg)",
    capacityKg: 1000,
    baseFareInr: 950,
    ratePerKmInr: 42,
    fuelCostPerKmInr: 10.5,
    soloMinTripInr: 1450,
    maintenanceBufferInr: 150,
  },
  bolero: {
    id: "bolero",
    name: "Mahindra Bolero Pickup (1,500 kg)",
    capacityKg: 1500,
    baseFareInr: 1250,
    ratePerKmInr: 50,
    fuelCostPerKmInr: 12.5,
    soloMinTripInr: 1850,
    maintenanceBufferInr: 200,
  },
};

export interface PoolOrderInput {
  id: string;
  title: string;
  category: string;
  location: string;
  quantity: number;
  unit: string;
  amount: number;
  weightKg?: number;
  buyerName?: string;
  isDemo?: boolean;
}

export interface PoolOrderShare extends PoolOrderInput {
  weightKg: number;
  localityName: string;
  zone: string;
  shareInr: number;
  soloEstimateInr: number;
  savingsInr: number;
  savingsPct: number;
}

export interface PoolEvaluation {
  vehicle: VehicleSpec;
  orderedStops: PoolOrderShare[];
  routeAreaSummary: string;
  combinedWeightKg: number;
  utilizationPct: number;
  overCapacity: boolean;
  totalRouteKm: number;
  vehicleCostInr: number;
  fuelCostInr: number;
  driverNetProfitInr: number;
  totalSoloCostInr: number;
  totalBuyerSavingsInr: number;
  co2SavedVsSoloTripsKg: number;
}

export const SAMPLE_COIMBATORE_ORDERS: PoolOrderInput[] = [
  {
    id: "demo-tx-1",
    title: "Vitrified floor tiles (Grade A)",
    category: "Tiles",
    location: "Gandhipuram",
    quantity: 140,
    unit: "sq.ft",
    amount: 6300,
    weightKg: 310,
    buyerName: "Karthik Builders",
    isDemo: true,
  },
  {
    id: "demo-tx-2",
    title: "Chamber red bricks (salvaged)",
    category: "Bricks & Blocks",
    location: "Peelamedu",
    quantity: 150,
    unit: "pieces",
    amount: 900,
    weightKg: 480,
    buyerName: "Meena Renovations",
    isDemo: true,
  },
  {
    id: "demo-tx-3",
    title: "Teak flush doors (4 pcs)",
    category: "Doors & Windows",
    location: "Saravanampatti",
    quantity: 4,
    unit: "pieces",
    amount: 8400,
    weightKg: 112,
    buyerName: "Arun Homes",
    isDemo: true,
  },
  {
    id: "demo-tx-4",
    title: "TMT steel rods (12mm surplus)",
    category: "Steel",
    location: "Singanallur",
    quantity: 220,
    unit: "kg",
    amount: 10560,
    weightKg: 220,
    buyerName: "Kovai Fabrication",
    isDemo: true,
  },
  {
    id: "demo-tx-5",
    title: "Ceramic wash basins & fittings",
    category: "Sanitaryware",
    location: "RS Puram",
    quantity: 8,
    unit: "pieces",
    amount: 10400,
    weightKg: 128,
    buyerName: "Sri Lakshmi Interiors",
    isDemo: true,
  },
];

function computeOrderWeight(order: PoolOrderInput): number {
  if (typeof order.weightKg === "number" && order.weightKg > 0) {
    return Math.round(order.weightKg * 10) / 10;
  }
  return Math.max(10, estimateWeightKg(order.category, order.quantity, order.unit));
}

function orderStopsNearestNeighbor(orders: PoolOrderInput[]): PoolOrderInput[] {
  if (orders.length <= 2) return [...orders];
  const remaining = [...orders];
  const route: PoolOrderInput[] = [remaining.shift()!];

  while (remaining.length > 0) {
    const last = route[route.length - 1];
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = roadDistanceKm(last.location, remaining[i].location);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    route.push(remaining.splice(bestIdx, 1)[0]);
  }
  return route;
}

export function evaluatePoolSelection(
  orders: PoolOrderInput[],
  vehicleId: VehicleId = "tata_ace"
): PoolEvaluation {
  const vehicle = VEHICLES[vehicleId] ?? VEHICLES.tata_ace;

  if (orders.length === 0) {
    return {
      vehicle,
      orderedStops: [],
      routeAreaSummary: "No stops selected",
      combinedWeightKg: 0,
      utilizationPct: 0,
      overCapacity: false,
      totalRouteKm: 0,
      vehicleCostInr: 0,
      fuelCostInr: 0,
      driverNetProfitInr: 0,
      totalSoloCostInr: 0,
      totalBuyerSavingsInr: 0,
      co2SavedVsSoloTripsKg: 0,
    };
  }

  const ordered = orderStopsNearestNeighbor(orders);
  const weights = ordered.map(computeOrderWeight);
  const combinedWeightKg = Math.round(weights.reduce((s, w) => s + w, 0) * 10) / 10;
  const utilizationPct = Math.round((combinedWeightKg / vehicle.capacityKg) * 100);
  const overCapacity = combinedWeightKg > vehicle.capacityKg;

  // Calculate multi-stop road distance (approach 4 km + legs between stops + final 5 km drop-off)
  let legKm = 9;
  for (let i = 0; i < ordered.length - 1; i++) {
    legKm += roadDistanceKm(ordered[i].location, ordered[i + 1].location);
  }
  const totalRouteKm = Math.round(legKm * 10) / 10;

  // Driver quote scales cleanly with distance and stop count (each extra stop +₹200 loading fee)
  const stopHandlingInr = Math.max(0, ordered.length - 1) * 220;
  const rawCost = vehicle.baseFareInr + totalRouteKm * vehicle.ratePerKmInr + stopHandlingInr;
  const vehicleCostInr = Math.round(rawCost / 50) * 50;

  const fuelCostInr = Math.round(totalRouteKm * vehicle.fuelCostPerKmInr);
  const driverNetProfitInr = Math.max(
    0,
    vehicleCostInr - fuelCostInr - vehicle.maintenanceBufferInr
  );

  // Split cost proportionally by weight; compare each stop against solo vehicle hire
  let allocated = 0;
  const orderedStops: PoolOrderShare[] = ordered.map((order, idx) => {
    const loc = findLocality(order.location);
    const weightKg = weights[idx];
    const isLast = idx === ordered.length - 1;
    const shareInr = isLast
      ? Math.max(0, vehicleCostInr - allocated)
      : Math.round((vehicleCostInr * weightKg) / combinedWeightKg);
    allocated += shareInr;

    const soloEstimateInr = Math.round(
      (vehicle.soloMinTripInr + (weightKg / vehicle.capacityKg) * 450) / 50
    ) * 50;
    const savingsInr = Math.max(0, soloEstimateInr - shareInr);
    const savingsPct = soloEstimateInr > 0 ? Math.round((savingsInr / soloEstimateInr) * 100) : 0;

    return {
      ...order,
      weightKg,
      localityName: loc.name,
      zone: loc.zone,
      shareInr,
      soloEstimateInr,
      savingsInr,
      savingsPct,
    };
  });

  const totalSoloCostInr = orderedStops.reduce((s, o) => s + o.soloEstimateInr, 0);
  const totalBuyerSavingsInr = Math.max(0, totalSoloCostInr - vehicleCostInr);

  // Solo trips avoided ≈ (n - 1) * 10 km * 0.27 kg CO2/km for light commercial trucks
  const avoidedKm = Math.max(0, (ordered.length - 1) * 10.5);
  const co2SavedVsSoloTripsKg = Math.round(avoidedKm * 0.27 * 10) / 10;

  const uniqueAreas = Array.from(new Set(orderedStops.map((s) => s.localityName)));
  const routeAreaSummary =
    uniqueAreas.length <= 3
      ? uniqueAreas.join(" → ")
      : `${uniqueAreas.slice(0, 2).join(" → ")} +${uniqueAreas.length - 2} areas`;

  return {
    vehicle,
    orderedStops,
    routeAreaSummary,
    combinedWeightKg,
    utilizationPct,
    overCapacity,
    totalRouteKm,
    vehicleCostInr,
    fuelCostInr,
    driverNetProfitInr,
    totalSoloCostInr,
    totalBuyerSavingsInr,
    co2SavedVsSoloTripsKg,
  };
}

export function clusterOrdersIntoPools(
  orders: PoolOrderInput[],
  vehicleId: VehicleId = "tata_ace"
): PoolEvaluation[] {
  const vehicle = VEHICLES[vehicleId] ?? VEHICLES.tata_ace;
  const remaining = [...orders];
  const clusters: PoolEvaluation[] = [];

  while (remaining.length > 0) {
    const seed = remaining.shift()!;
    const group: PoolOrderInput[] = [seed];
    let currentWeight = computeOrderWeight(seed);

    let added = true;
    while (added && remaining.length > 0) {
      added = false;
      let bestIdx = -1;
      let bestDist = Infinity;

      for (let i = 0; i < remaining.length; i++) {
        const candidate = remaining[i];
        const candWeight = computeOrderWeight(candidate);
        if (currentWeight + candWeight > vehicle.capacityKg) continue;

        const dist = roadDistanceKm(group[group.length - 1].location, candidate.location);
        if (dist <= 12 && dist < bestDist) {
          bestDist = dist;
          bestIdx = i;
        }
      }

      if (bestIdx !== -1) {
        const next = remaining.splice(bestIdx, 1)[0];
        group.push(next);
        currentWeight += computeOrderWeight(next);
        added = true;
      }
    }

    clusters.push(evaluatePoolSelection(group, vehicleId));
  }

  return clusters;
}
