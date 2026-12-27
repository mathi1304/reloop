import test from "node:test";
import assert from "node:assert/strict";
import {
  estimateWeightKg,
  getMaterialClass,
  LANDFILL_DUMPING_COST_INR,
  simulateTimeDecay,
  suggestPricing,
} from "../src/lib/pricing";

test("Grade A (new) tiles suggest 70% of virgin benchmark with positive pricing", () => {
  const res = suggestPricing({
    category: "Tiles",
    condition: "new",
    quantity: 100,
    unit: "sq.ft",
    originalUnitPrice: 100,
  });

  assert.equal(res.grade, "A");
  assert.equal(res.materialClass, "FINISH");
  assert.equal(res.pricingType, "positive");
  assert.equal(res.suggestedUnitPrice, 70);
  assert.equal(res.wholesaleFloorUnitPrice, 25);
  assert.equal(res.totalLotValue, 7000);
  assert.equal(res.buyerSavingsVsVirginInr, 3000);
  assert.equal(res.clearanceSubsidyInr, 0);
});

test("Grade C rubble activates negative pricing subsidy between -500 and -1000", () => {
  const res = suggestPricing({
    category: "Bricks & Blocks",
    condition: "fair",
    quantity: 300,
    unit: "pieces",
    title: "Broken demolition brick rubble",
  });

  assert.equal(res.grade, "C");
  assert.equal(res.materialClass, "FUNGIBLE_BULK");
  assert.equal(res.pricingType, "negative_subsidy");
  assert.equal(res.suggestedUnitPrice, 0);
  assert.ok(
    res.clearanceSubsidyInr <= -500 && res.clearanceSubsidyInr >= -1000,
    `Expected subsidy between -1000 and -500, got ${res.clearanceSubsidyInr}`
  );
  assert.equal(
    res.netSavingsVsDumpingInr,
    LANDFILL_DUMPING_COST_INR + res.clearanceSubsidyInr
  );
});

test("Category-specific weight estimation and material class separation work accurately", () => {
  assert.equal(estimateWeightKg("Bricks & Blocks", 100, "pieces"), 320);
  assert.equal(estimateWeightKg("Tiles", 100, "sq.ft"), 220);
  assert.equal(estimateWeightKg("Steel", 250, "kg"), 250);
  assert.equal(getMaterialClass("Tiles"), "FINISH");
  assert.equal(getMaterialClass("Doors & Windows"), "FINISH");
  assert.equal(getMaterialClass("Bricks & Blocks"), "FUNGIBLE_BULK");
  assert.equal(getMaterialClass("Steel"), "FUNGIBLE_BULK");
});

test("Time-decay & Hard Channel Firewall enforce Grade A wholesale floor and hide negative Grade C from buyers", () => {
  const gradeAEnd = simulateTimeDecay(
    { category: "Tiles", condition: "new", quantity: 100, unit: "sq.ft", originalUnitPrice: 100 },
    24,
    24
  );
  assert.equal(gradeAEnd.currentUnitPrice, 25); // 25% wholesale floor held
  assert.equal(gradeAEnd.clearanceSubsidyInr, 0);
  assert.equal(gradeAEnd.channel, "TIER3_VERIFIED_MICRO_HUB");
  assert.equal(gradeAEnd.visibleToBuyerMarketplace, false);

  const gradeBEnd = simulateTimeDecay(
    { category: "Wood", condition: "good", quantity: 50, unit: "sq.ft" },
    24,
    24
  );
  assert.equal(gradeBEnd.currentUnitPrice, 0);
  assert.equal(gradeBEnd.visibleToBuyerMarketplace, true);

  const gradeCFirewall = simulateTimeDecay(
    { category: "Bricks & Blocks", condition: "fair", quantity: 300, unit: "pieces", title: "Brick rubble" },
    18,
    24
  );
  assert.equal(gradeCFirewall.visibleToBuyerMarketplace, false);
  assert.equal(gradeCFirewall.channel, "TIER3_VERIFIED_RECYCLER");
  assert.ok(gradeCFirewall.clearanceSubsidyInr <= -500 && gradeCFirewall.clearanceSubsidyInr >= -1000);
  assert.ok(gradeCFirewall.netSavingsVsDumpingInr >= 1000);
});
