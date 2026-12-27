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

  const shareSum = evalRes.orderedStops.reduce((sum, s) => sum + s.shareInr, 0);
  assert.equal(shareSum, evalRes.vehicleCostInr);
  assert.ok(evalRes.driverNetProfitInr > 0);
  assert.ok(evalRes.totalBuyerSavingsInr > 0);
  assert.ok(evalRes.co2SavedVsSoloTripsKg > 0);
});

test("Tata Ace flags over-capacity loads while Bolero accepts them", () => {
  const heavySet = SAMPLE_COIMBATORE_ORDERS.slice(0, 4); // 1122 kg
  const ace = evaluatePoolSelection(heavySet, "tata_ace");
  const bolero = evaluatePoolSelection(heavySet, "bolero");

  assert.equal(ace.overCapacity, true);
  assert.equal(bolero.overCapacity, false);
});

test("Auto-clustering splits Coimbatore orders into capacity-safe trips", () => {
  const clusters = clusterOrdersIntoPools(SAMPLE_COIMBATORE_ORDERS, "tata_ace");

  assert.ok(clusters.length >= 2);
  for (const c of clusters) {
    assert.equal(c.overCapacity, false);
    assert.ok(c.combinedWeightKg <= 1000);
  }
});
