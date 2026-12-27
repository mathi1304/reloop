import test from "node:test";
import assert from "node:assert/strict";
import {
  estimateWeightKg,
  LANDFILL_DUMPING_COST_INR,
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
  assert.equal(res.pricingType, "positive");
  assert.equal(res.suggestedUnitPrice, 70);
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

test("Category-specific weight estimation scales accurately", () => {
  assert.equal(estimateWeightKg("Bricks & Blocks", 100, "pieces"), 320);
  assert.equal(estimateWeightKg("Tiles", 100, "sq.ft"), 220);
  assert.equal(estimateWeightKg("Steel", 250, "kg"), 250);
});
