import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { scoreListingMatch, type BuyerPreferences } from "@/lib/matcher";
import { suggestPricing, type MaterialCondition } from "@/lib/pricing";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const sp = request.nextUrl.searchParams;

  const supabase = await createClient();
  const { data: material, error } = await supabase
    .from("materials")
    .select("id, title, category, condition, price, quantity, unit, location, status")
    .eq("id", id)
    .single();

  if (error || !material) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  const rawCond = sp.get("condition");
  const preferredCondition: MaterialCondition | undefined =
    rawCond === "new" || rawCond === "good" || rawCond === "fair" ? rawCond : undefined;

  const prefs: BuyerPreferences = {
    buyerLocation: sp.get("location") || undefined,
    preferredCondition,
    maxUnitPrice: sp.get("maxPrice") ? Number(sp.get("maxPrice")) : undefined,
    desiredQuantity: sp.get("qty") ? Number(sp.get("qty")) : undefined,
  };

  const condition = (
    material.condition === "new" || material.condition === "good" || material.condition === "fair"
      ? material.condition
      : "good"
  ) as MaterialCondition;

  const match = scoreListingMatch(
    {
      id: material.id,
      title: material.title,
      category: material.category,
      condition,
      price: Number(material.price),
      quantity: Number(material.quantity),
      unit: material.unit,
      location: material.location,
    },
    prefs
  );

  const pricing = suggestPricing({
    category: material.category,
    condition,
    quantity: Number(material.quantity),
    unit: material.unit,
    title: material.title,
  });

  return NextResponse.json({
    listingId: material.id,
    match,
    pricing,
  });
}
