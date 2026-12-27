import test from "node:test";
import assert from "node:assert/strict";
import { buildImpactReportCsv, sanitizeCsvCell } from "../src/lib/csv";

test("CSV sanitizer neutralizes spreadsheet formula injection prefixes and escapes quotes", () => {
  assert.equal(sanitizeCsvCell('=CMD("calc")'), `"'=CMD(""calc"")"`);
  assert.equal(sanitizeCsvCell("+SUM(A1:A2)"), `"'+SUM(A1:A2)"`);
  assert.equal(sanitizeCsvCell("-100"), `"'-100"`);
  assert.equal(sanitizeCsvCell("@attacker"), `"'@attacker"`);
  assert.equal(sanitizeCsvCell("Vitrified Tiles"), `"Vitrified Tiles"`);
});

test("Impact CSV report includes category-aware weight, CO2e, dumping savings, and summary totals", () => {
  const csv = buildImpactReportCsv([
    {
      id: "tx-1",
      amount: 9000,
      status: "completed",
      created_at: "2026-12-27T06:00:00Z",
      materials: { title: "12mm TMT Steel", category: "Steel", quantity: 200, unit: "kg" },
    },
    {
      id: "tx-2",
      amount: 1200,
      status: "initiated",
      created_at: "2026-12-27T07:00:00Z",
      materials: { title: "Red Bricks", category: "Bricks & Blocks", quantity: 100, unit: "pieces" },
    },
  ]);

  const lines = csv.split("\n");
  assert.equal(lines.length, 4); // header + 2 rows + totals
  assert.match(lines[0], /Est\. Weight Diverted \(kg\)/);
  assert.match(lines[0], /Est\. CO2e Saved \(kg\)/);
  // Completed row counts weight (200 kg), CO2e (370 kg), dumping saved (2000)
  assert.match(lines[1], /"200","370","2000"/);
  // Initiated row does not count diversion yet
  assert.match(lines[2], /"0","0","0"/);
  // Summary row aggregates properly
  assert.match(lines[3], /^"TOTAL","2 order\(s\)"/);
  assert.match(lines[3], /"10200","","200","370","2000"/);
});
