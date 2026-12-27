import { findLocality, getRecyclingHub, roadDistanceKm } from "./coimbatore";
import {
  estimateWeightKg,
  getMaterialClass,
  type MaterialClass,
} from "./pricing";

export type VehicleId = "tata_ace" | "bolero" | "eicher";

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
    name: "Bolero Pickup (1,500 kg)",
    capacityKg: 1500,
    baseFareInr: 1250,
    ratePerKmInr: 50,
    fuelCostPerKmInr: 12.5,
    soloMinTripInr: 1850,
    maintenanceBufferInr: 200,
  },
  eicher: {
    id: "eicher",
    name: "Eicher 14ft (4,000 kg)",
    capacityKg: 4000,
    baseFareInr: 2100,
    ratePerKmInr: 68,
    fuelCostPerKmInr: 19.5,
    soloMinTripInr: 3200,
    maintenanceBufferInr: 350,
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
  materialClass: MaterialClass;
  localityName: string;
  zone: string;
  shareInr: number;
  soloEstimateInr: number;
  savingsInr: number;
  savingsPct: number;
}

export interface PoolEvaluationOptions {
  routeToRecyclingHub?: boolean;
}

export interface PoolEvaluation {
  vehicle: VehicleSpec;
  orderedStops: PoolOrderShare[];
  routeAreaSummary: string;
  routeToRecyclingHub: boolean;
  recyclingHubName: string | null;
  recyclingLegKm: number;
  recyclerScrapPayoutInr: number;
  hasMixedFinishWarning: boolean;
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
    title: "Demolition brick rubble (Grade C clearance)",
    category: "Bricks & Blocks",
    location: "RS Puram",
    quantity: 120,
    unit: "pieces",
    amount: 0,
    weightKg: 380,
    buyerName: "Pollachi Rd C&D Intake",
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
  vehicleId: VehicleId = "tata_ace",
  options: PoolEvaluationOptions = {}
): PoolEvaluation {
  const vehicle = VEHICLES[vehicleId] ?? VEHICLES.tata_ace;
  const routeToRecyclingHub = Boolean(options.routeToRecyclingHub);
  const hub = getRecyclingHub();

  if (orders.length === 0) {
    return {
      vehicle,
      orderedStops: [],
      routeAreaSummary: "No stops selected",
      routeToRecyclingHub,
      recyclingHubName: routeToRecyclingHub ? hub.name : null,
      recyclingLegKm: 0,
      recyclerScrapPayoutInr: 0,
      hasMixedFinishWarning: false,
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

  // Approach 4 km + pickup legs + final drop-off (either 5 km local or road leg to Pollachi Rd C&D Plant)
  let legKm = 4;
  for (let i = 0; i < ordered.length - 1; i++) {
    legKm += roadDistanceKm(ordered[i].location, ordered[i + 1].location);
  }
  const recyclingLegKm = routeToRecyclingHub
    ? roadDistanceKm(ordered[ordered.length - 1].location, hub.name)
    : 0;
  legKm += routeToRecyclingHub ? recyclingLegKm : 5;

  const totalRouteKm = Math.round(legKm * 10) / 10;

  // Driver quote scales cleanly with distance and stop count
  const stopHandlingInr = Math.max(0, ordered.length - 1) * 220;
  const rawCost = vehicle.baseFareInr + totalRouteKm * vehicle.ratePerKmInr + stopHandlingInr;
  const vehicleCostInr = Math.round(rawCost / 50) * 50;

  const fuelCostInr = Math.round(totalRouteKm * vehicle.fuelCostPerKmInr);

  // Authorized C&D plant scrap/aggregate intake payout (~₹0.90/kg for fungible bulk routed to hub)
  const fungibleWeightKg = ordered.reduce(
    (sum, o, i) => (getMaterialClass(o.category) === "FUNGIBLE_BULK" ? sum + weights[i] : sum),
    0
  );
  const recyclerScrapPayoutInr = routeToRecyclingHub
    ? Math.round((fungibleWeightKg * 0.9) / 50) * 50
    : 0;

  const driverNetProfitInr = Math.max(
    0,
    vehicleCostInr + recyclerScrapPayoutInr - fuelCostInr - vehicle.maintenanceBufferInr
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

    const soloEstimateInr =
      Math.round((vehicle.soloMinTripInr + (weightKg / vehicle.capacityKg) * 450) / 50) * 50;
    const savingsInr = Math.max(0, soloEstimateInr - shareInr);
    const savingsPct = soloEstimateInr > 0 ? Math.round((savingsInr / soloEstimateInr) * 100) : 0;

    return {
      ...order,
      weightKg,
      materialClass: getMaterialClass(order.category),
      localityName: loc.name,
      zone: loc.zone,
      shareInr,
      soloEstimateInr,
      savingsInr,
      savingsPct,
    };
  });

  const finishCount = orderedStops.filter((s) => s.materialClass === "FINISH").length;
  const hasMixedFinishWarning = finishCount >= 2;

  const totalSoloCostInr = orderedStops.reduce((s, o) => s + o.soloEstimateInr, 0);
  const totalBuyerSavingsInr = Math.max(0, totalSoloCostInr - vehicleCostInr);

  const avoidedKm = Math.max(0, (ordered.length - 1) * 10.5);
  const co2SavedVsSoloTripsKg = Math.round(avoidedKm * 0.27 * 10) / 10;

  const uniqueAreas = Array.from(new Set(orderedStops.map((s) => s.localityName)));
  const baseAreaSummary =
    uniqueAreas.length <= 3
      ? uniqueAreas.join(" → ")
      : `${uniqueAreas.slice(0, 2).join(" → ")} +${uniqueAreas.length - 2} areas`;
  const routeAreaSummary = routeToRecyclingHub
    ? `${baseAreaSummary} → ${hub.name}`
    : baseAreaSummary;

  return {
    vehicle,
    orderedStops,
    routeAreaSummary,
    routeToRecyclingHub,
    recyclingHubName: routeToRecyclingHub ? hub.name : null,
    recyclingLegKm,
    recyclerScrapPayoutInr,
    hasMixedFinishWarning,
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
  vehicleId: VehicleId = "tata_ace",
  options: PoolEvaluationOptions = {}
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

    clusters.push(evaluatePoolSelection(group, vehicleId, options));
  }

  return clusters;
}
