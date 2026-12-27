import { COIMBATORE_LOCALITIES, findLocality } from "./coimbatore";
import { suggestPricing, type MaterialCondition, type PricingSuggestion } from "./pricing";

export interface ParsedListing {
  title: string;
  category: string;
  quantity: number;
  unit: "pieces" | "kg" | "bags" | "sq.ft";
  condition: MaterialCondition;
  location: string;
  description: string;
  pricing: PricingSuggestion;
  source: "gemini" | "deterministic";
}

const CATEGORY_RULES: Array<{ category: string; pattern: RegExp }> = [
  {
    category: "Tiles",
    pattern: /\b(tiles?|vitrified|ceramic|granite|marble|flooring|porcelain|mosaic)\b/i,
  },
  {
    category: "Doors & Windows",
    pattern: /\b(doors?|windows?|frames?|shutters?|upvc|grill|aluminium\s+window)\b/i,
  },
  {
    category: "Steel",
    pattern: /\b(steel|tmt|rebar|iron|rods?|beams?|angles?|channels?|ms\s+pipe|scrap\s+metal)\b/i,
  },
  {
    category: "Bricks & Blocks",
    pattern: /\b(bricks?|blocks?|aac|hollow\s+block|paver|rubble|debris|malba|concrete\s+waste)\b/i,
  },
  {
    category: "Wood",
    pattern: /\b(wood|wooden|teak|plywood|timber|plank|mdf|shuttering|rafter)\b/i,
  },
  {
    category: "Sanitaryware",
    pattern: /\b(basin|sink|toilet|commode|wc|faucet|tap|shower|sanitary|bathroom|bathtub)\b/i,
  },
  {
    category: "Electrical",
    pattern: /\b(wire|cable|switch|mcb|panel|conduit|led|light|fan|electrical|db\s+box)\b/i,
  },
];

function detectCategory(text: string): string {
  for (const rule of CATEGORY_RULES) {
    if (rule.pattern.test(text)) return rule.category;
  }
  return "Other";
}

function detectCondition(text: string): MaterialCondition {
  if (/\b(rubble|debris|broken|crushed|rough|worn|fair|grade\s*c|demolition|malba|clearance)\b/i.test(text)) {
    return "fair";
  }
  if (/\b(new|unused|surplus|unopened|boxed|brand\s*new|grade\s*a|extra|leftover\s*box)\b/i.test(text)) {
    return "new";
  }
  return "good";
}

function detectUnitAndQty(text: string, category: string): {
  quantity: number;
  unit: ParsedListing["unit"];
} {
  const unitMatch = text.match(
    /(\d+(?:\.\d+)?)\s*(sq\.?\s*ft|sqft|sft|kg|kgs|kilograms?|tonnes?|tons?|bags?|sacks?|pieces?|pcs?|nos?|units?)\b/i
  );

  if (unitMatch) {
    const rawNum = Number(unitMatch[1]);
    const rawUnit = unitMatch[2].toLowerCase().replace(/\s+/g, "");
    if (/^(tonnes?|tons?)$/.test(rawUnit)) {
      return { quantity: Math.max(1, Math.round(rawNum * 1000)), unit: "kg" };
    }
    if (/^(sq\.?ft|sqft|sft)$/.test(rawUnit)) {
      return { quantity: Math.max(1, Math.round(rawNum)), unit: "sq.ft" };
    }
    if (/^(kg|kgs|kilograms?)$/.test(rawUnit)) {
      return { quantity: Math.max(1, Math.round(rawNum)), unit: "kg" };
    }
    if (/^(bags?|sacks?)$/.test(rawUnit)) {
      return { quantity: Math.max(1, Math.round(rawNum)), unit: "bags" };
    }
    return { quantity: Math.max(1, Math.round(rawNum)), unit: "pieces" };
  }

  const anyNum = text.match(/\b(\d+)\b/);
  const quantity = anyNum ? Math.max(1, Number(anyNum[1])) : 50;
  const defaultUnit: ParsedListing["unit"] =
    category === "Tiles" || category === "Wood"
      ? "sq.ft"
      : category === "Steel"
        ? "kg"
        : category === "Other"
          ? "bags"
          : "pieces";

  return { quantity, unit: defaultUnit };
}

function detectLocation(text: string): string {
  const lower = text.toLowerCase();
  for (const loc of COIMBATORE_LOCALITIES) {
    if (lower.includes(loc.name.toLowerCase())) return loc.name;
  }
  const inMatch = text.match(/\b(?:in|at|near|from)\s+([A-Za-z][A-Za-z\s.]{2,24})/i);
  if (inMatch) {
    const candidate = inMatch[1].replace(/\b(good|new|fair|condition|grade|only)\b.*$/i, "").trim();
    if (candidate.length >= 3) {
      return findLocality(candidate).name;
    }
  }
  return findLocality(text).name;
}

function buildCleanTitle(text: string, category: string): string {
  const cleaned = text
    .replace(/\b(?:in|at|near|from)\s+[A-Za-z\s.]+$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (cleaned.length >= 6 && cleaned.length <= 68) {
    return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
  }
  if (cleaned.length > 68) {
    return cleaned.slice(0, 65).trim() + "...";
  }
  return `Surplus ${category}`;
}

export function parseListingDeterministic(rawText: string): ParsedListing {
  const text = rawText.trim();
  const category = detectCategory(text);
  const condition = detectCondition(text);
  const { quantity, unit } = detectUnitAndQty(text, category);
  const location = detectLocation(text);
  const title = buildCleanTitle(text, category);
  const pricing = suggestPricing({
    category,
    condition,
    quantity,
    unit,
    title: text,
  });

  return {
    title,
    category,
    quantity,
    unit,
    condition,
    location,
    description: `${text}. Auto-classified as ${pricing.gradeLabel} (~${pricing.estimatedWeightKg} kg est.).`,
    pricing,
    source: "deterministic",
  };
}
