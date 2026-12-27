import test from "node:test";
import assert from "node:assert/strict";
import {
  clusterOrdersIntoPools,
  evaluatePoolSelection,
  SAMPLE_COIMBATORE_ORDERS,
} from "../src/lib/pooling";

test("Pooled buyer shares sum exactly to total vehicle quote and produce positive driver net profit", () => {
  const subset = SAMPLE_COIMBATORE_ORDERS.slice(0, 3); // 310 + 480 + 112 = 902 kg
  const evalRes = evaluatePoolSelection(subset, "tata_ace");

  assert.equal(evalRes.overCapacity, false);
  assert.equal(evalRes.combinedWeightKg, 902);
  assert.equal(evalRes.utilizationPct, 90);
  assert.equal(evalRes.hasMixedFinishWarning, true); // Tiles + Doors (2 FINISH lots)

  const shareSum = evalRes.orderedStops.reduce((sum, s) => sum + s.shareInr, 0);
  assert.equal(shareSum, evalRes.vehicleCostInr);
  assert.ok(evalRes.driverNetProfitInr > 0);
  assert.ok(evalRes.totalBuyerSavingsInr > 0);
  assert.ok(evalRes.co2SavedVsSoloTripsKg > 0);
});

test("Tata Ace flags over-capacity loads while Bolero and Eicher accept them", () => {
  const heavySet = SAMPLE_COIMBATORE_ORDERS.slice(0, 4); // 1122 kg
  const ace = evaluatePoolSelection(heavySet, "tata_ace");
  const bolero = evaluatePoolSelection(heavySet, "bolero");
  const eicher = evaluatePoolSelection(SAMPLE_COIMBATORE_ORDERS, "eicher"); // 1502 kg

  assert.equal(ace.overCapacity, true);
  assert.equal(bolero.overCapacity, false);
  assert.equal(eicher.overCapacity, false);
  assert.equal(eicher.vehicle.capacityKg, 4000);
});

test("Pollachi Road C&D Recycling Plant route appends hub leg and scrap intake payout", () => {
  const bulkOnly = SAMPLE_COIMBATORE_ORDERS.filter(
    (o) => o.category === "Bricks & Blocks" || o.category === "Steel"
  );
  const standard = evaluatePoolSelection(bulkOnly, "bolero", { routeToRecyclingHub: false });
  const toHub = evaluatePoolSelection(bulkOnly, "bolero", { routeToRecyclingHub: true });

  assert.equal(toHub.routeToRecyclingHub, true);
  assert.equal(toHub.hasMixedFinishWarning, false);
  assert.match(toHub.routeAreaSummary, /Pollachi Road C&D Plant/);
  assert.ok(toHub.recyclingLegKm > 0);
  assert.ok(toHub.recyclerScrapPayoutInr > 0);
  assert.ok(toHub.driverNetProfitInr > standard.driverNetProfitInr);
});

test("Auto-clustering splits Coimbatore orders into capacity-safe trips", () => {
  const clusters = clusterOrdersIntoPools(SAMPLE_COIMBATORE_ORDERS, "tata_ace");

  assert.ok(clusters.length >= 2);
  for (const c of clusters) {
    assert.equal(c.overCapacity, false);
    assert.ok(c.combinedWeightKg <= 1000);
  }
});
