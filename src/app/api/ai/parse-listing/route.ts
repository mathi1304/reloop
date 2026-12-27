import { NextResponse, type NextRequest } from "next/server";
import { CATEGORIES } from "@/lib/constants";
import { findLocality } from "@/lib/coimbatore";
import { parseListingDeterministic, type ParsedListing } from "@/lib/listing-parser";
import { suggestPricing, type MaterialCondition } from "@/lib/pricing";

const ALLOWED_UNITS = new Set(["pieces", "kg", "bags", "sq.ft"]);
const ALLOWED_CONDITIONS = new Set<MaterialCondition>(["new", "good", "fair"]);

async function tryGeminiParse(text: string): Promise<ParsedListing | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const prompt = [
      "Extract construction material listing fields from the user note for Coimbatore, India.",
      `Allowed categories: ${CATEGORIES.join(", ")}.`,
      "Allowed units: pieces, kg, bags, sq.ft.",
      "Allowed conditions: new (Grade A unused/surplus), good (Grade B salvaged), fair (Grade C rough/rubble).",
      'Return ONLY JSON with keys: title, category, quantity, unit, condition, location, description.',
      `Input: ${text}`,
    ].join("\n");

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.1,
          },
        }),
      }
    );

    if (!res.ok) return null;
    const payload = await res.json();
    const rawJson = payload?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof rawJson !== "string") return null;

    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const fallback = parseListingDeterministic(text);

    const category =
      typeof parsed.category === "string" && CATEGORIES.includes(parsed.category)
        ? parsed.category
        : fallback.category;
    const unit =
      typeof parsed.unit === "string" && ALLOWED_UNITS.has(parsed.unit)
        ? (parsed.unit as ParsedListing["unit"])
        : fallback.unit;
    const condition =
      typeof parsed.condition === "string" &&
      ALLOWED_CONDITIONS.has(parsed.condition as MaterialCondition)
        ? (parsed.condition as MaterialCondition)
        : fallback.condition;
    const quantity =
      typeof parsed.quantity === "number" && Number.isFinite(parsed.quantity) && parsed.quantity > 0
        ? Math.round(parsed.quantity)
        : fallback.quantity;
    const location =
      typeof parsed.location === "string" && parsed.location.trim().length > 1
        ? findLocality(parsed.location).name
        : fallback.location;
    const title =
      typeof parsed.title === "string" && parsed.title.trim().length >= 3
        ? parsed.title.trim().slice(0, 80)
        : fallback.title;
    const description =
      typeof parsed.description === "string" && parsed.description.trim().length > 0
        ? parsed.description.trim().slice(0, 300)
        : fallback.description;

    const pricing = suggestPricing({
      category,
      condition,
      quantity,
      unit,
      title: `${title} ${text}`,
    });

    return {
      title,
      category,
      quantity,
      unit,
      condition,
      location,
      description,
      pricing,
      source: "gemini",
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function POST(request: NextRequest) {
  let body: { text?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (text.length < 4) {
    return NextResponse.json(
      { error: "Describe the material in a few words (e.g. '200 sq.ft vitrified tiles in RS Puram')." },
      { status: 400 }
    );
  }

  if (text.length > 400) {
    return NextResponse.json(
      { error: "Description is too long (max 400 characters)." },
      { status: 400 }
    );
  }

  const aiResult = await tryGeminiParse(text);
  const result = aiResult ?? parseListingDeterministic(text);

  return NextResponse.json(result);
}
