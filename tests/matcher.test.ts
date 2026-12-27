import test from "node:test";
import assert from "node:assert/strict";
import { findLocality, roadDistanceKm } from "../src/lib/coimbatore";
import { rankListingsForBuyer, scoreListingMatch } from "../src/lib/matcher";

test("Coimbatore geo lookup resolves locality aliases and road distances", () => {
  assert.equal(findLocality("R.S. Puram, Coimbatore").name, "RS Puram");
  assert.equal(findLocality("avinashi road peelamedu").name, "Peelamedu");

  const intra = roadDistanceKm("Peelamedu", "Peelamedu");
  const cross = roadDistanceKm("RS Puram", "Saravanampatti");
  assert.equal(intra, 1.2);
  assert.ok(cross > 6 && cross < 20, `Expected 6-20 km road distance, got ${cross}`);
});

test("Weighted matcher ranks nearby fair-priced Grade A listing above distant overpriced lot", () => {
  const ranked = rankListingsForBuyer(
    [
      {
        id: "far-expensive",
        title: "Old tiles",
        category: "Tiles",
        condition: "fair",
        price: 120,
        quantity: 5,
        unit: "sq.ft",
        location: "Pollachi Road C&D Plant",
      },
      {
        id: "near-great",
        title: "Unused vitrified tiles",
        category: "Tiles",
        condition: "new",
        price: 42,
        quantity: 120,
        unit: "sq.ft",
        location: "RS Puram",
      },
    ],
    {
      buyerLocation: "RS Puram",
      preferredCondition: "new",
      desiredQuantity: 100,
    }
  );

  assert.equal(ranked[0].id, "near-great");
  assert.ok(ranked[0].match.totalScore >= 85);
  assert.ok(ranked[0].match.totalScore > ranked[1].match.totalScore + 25);
});

test("Free clearance listing receives maximum price score", () => {
  const score = scoreListingMatch(
    {
      id: "clearance-1",
      title: "Demolition brick rubble",
      category: "Bricks & Blocks",
      condition: "fair",
      price: 0,
      quantity: 500,
      unit: "pieces",
      location: "Peelamedu",
    },
    { buyerLocation: "Peelamedu" }
  );

  assert.equal(score.breakdown.price, 100);
  assert.equal(score.breakdown.distance, 100);
});
