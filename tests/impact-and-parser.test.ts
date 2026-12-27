import test from "node:test";
import assert from "node:assert/strict";
import { aggregateImpact, formatBatchCode } from "../src/lib/impact";
import { parseListingDeterministic } from "../src/lib/listing-parser";

test("1-line listing parser extracts category, qty, unit, locality, and negative pricing for rubble", () => {
  const tiles = parseListingDeterministic("200 sq.ft unused vitrified floor tiles in RS Puram");
  assert.equal(tiles.category, "Tiles");
  assert.equal(tiles.quantity, 200);
  assert.equal(tiles.unit, "sq.ft");
  assert.equal(tiles.condition, "new");
  assert.equal(tiles.location, "RS Puram");
  assert.equal(tiles.pricing.pricingType, "positive");

  const rubble = parseListingDeterministic("450 broken red bricks rubble in Peelamedu fair condition");
  assert.equal(rubble.category, "Bricks & Blocks");
  assert.equal(rubble.condition, "fair");
  assert.equal(rubble.location, "Peelamedu");
  assert.equal(rubble.pricing.pricingType, "negative_subsidy");
  assert.ok(rubble.pricing.clearanceSubsidyInr <= -500);
});

test("Impact aggregator computes category-aware weights, CO2e, and dumping savings", () => {
  const stats = aggregateImpact([
    { category: "Steel", quantity: 200, unit: "kg", amountInr: 9000 },
    { category: "Bricks & Blocks", quantity: 100, unit: "pieces", amountInr: 600 },
  ]);

  assert.equal(stats.handoversCount, 2);
  assert.equal(stats.totalWeightKg, 520); // 200 + 320
  assert.ok(stats.totalCo2SavedKg > 400); // steel 370 + bricks 76.8
  assert.equal(stats.dumpingCostSavedInr, 4000);
  assert.equal(stats.byCategory.length, 2);
  assert.equal(formatBatchCode("12345678-abcd", null), "RLP-CBE-123456");
  assert.equal(formatBatchCode("12345678-abcd", "RL-A1B2C3D4"), "RL-A1B2C3D4");
});
