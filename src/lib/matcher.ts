import { roadDistanceKm } from "./coimbatore";
import { suggestPricing, type MaterialCondition } from "./pricing";

export interface MatchableListing {
  id: string;
  title: string;
  category: string;
  condition: MaterialCondition;
  price: number;
  quantity: number;
  unit: string;
  location: string;
}

export interface BuyerPreferences {
  buyerLocation?: string;
  preferredCondition?: MaterialCondition;
  maxUnitPrice?: number;
  desiredQuantity?: number;
  category?: string;
}

export interface MatchScoreBreakdown {
  distance: number; // 0-100 (weight 35%)
  grade: number; // 0-100 (weight 30%)
  price: number; // 0-100 (weight 20%)
  quantity: number; // 0-100 (weight 15%)
}

export interface MatchResult {
  listingId: string;
  totalScore: number; // 0-100 weighted integer
  tier: "Top Match" | "Strong Match" | "Good Fit" | "Fair Fit";
  distanceKm: number;
  breakdown: MatchScoreBreakdown;
  reasons: string[];
}

export const MATCH_WEIGHTS = {
  distance: 0.35,
  grade: 0.3,
  price: 0.2,
  quantity: 0.15,
} as const;

const CONDITION_RANK: Record<MaterialCondition, number> = {
  new: 3,
  good: 2,
  fair: 1,
};

function scoreDistance(km: number): number {
  if (km <= 2) return 100;
  if (km >= 25) return 10;
  return Math.round(100 - ((km - 2) / 23) * 90);
}

function scoreGrade(
  listingCondition: MaterialCondition,
  preferred?: MaterialCondition
): number {
  const actualRank = CONDITION_RANK[listingCondition] ?? 2;
  if (!preferred) {
    if (actualRank === 3) return 98;
    if (actualRank === 2) return 84;
    return 65;
  }
  const desiredRank = CONDITION_RANK[preferred] ?? 2;
  if (actualRank >= desiredRank) return 100;
  if (desiredRank - actualRank === 1) return 70;
  return 40;
}

function scorePrice(listing: MatchableListing, maxUnitPrice?: number): number {
  const benchmark = suggestPricing({
    category: listing.category,
    condition: listing.condition,
    quantity: listing.quantity,
    unit: listing.unit,
    title: listing.title,
  });

  if (listing.price <= 0) return 100; // free / subsidized clearance lot

  if (maxUnitPrice && maxUnitPrice > 0) {
    if (listing.price <= maxUnitPrice * 0.8) return 100;
    if (listing.price <= maxUnitPrice) return 86;
    const overRatio = (listing.price - maxUnitPrice) / maxUnitPrice;
    return Math.max(15, Math.round(80 - overRatio * 100));
  }

  const target = Math.max(1, benchmark.suggestedUnitPrice);
  const ratio = listing.price / target;
  if (ratio <= 0.85) return 100;
  if (ratio <= 1.05) return 88;
  if (ratio <= 1.3) return 72;
  return Math.max(25, Math.round(70 - (ratio - 1.3) * 55));
}

function scoreQuantity(actualQty: number, desiredQty?: number): number {
  const qty = Math.max(1, Number(actualQty) || 1);
  if (!desiredQty || desiredQty <= 0) {
    if (qty >= 50) return 92;
    if (qty >= 10) return 82;
    return 72;
  }
  if (qty >= desiredQty && qty <= desiredQty * 1.5) return 100;
  if (qty > desiredQty * 1.5) {
    const excessRatio = qty / desiredQty;
    return Math.max(55, Math.round(100 - (excessRatio - 1.5) * 18));
  }
  // Partial fulfillment
  return Math.max(25, Math.round((qty / desiredQty) * 95));
}

export function scoreListingMatch(
  listing: MatchableListing,
  prefs: BuyerPreferences = {}
): MatchResult {
  const distanceKm = roadDistanceKm(
    prefs.buyerLocation || "Gandhipuram",
    listing.location
  );
  const distance = scoreDistance(distanceKm);
  const grade = scoreGrade(listing.condition, prefs.preferredCondition);
  const price = scorePrice(listing, prefs.maxUnitPrice);
  const quantity = scoreQuantity(listing.quantity, prefs.desiredQuantity);

  const weighted =
    distance * MATCH_WEIGHTS.distance +
    grade * MATCH_WEIGHTS.grade +
    price * MATCH_WEIGHTS.price +
    quantity * MATCH_WEIGHTS.quantity;

  const totalScore = Math.max(0, Math.min(100, Math.round(weighted)));
  const tier: MatchResult["tier"] =
    totalScore >= 85
      ? "Top Match"
      : totalScore >= 72
        ? "Strong Match"
        : totalScore >= 58
          ? "Good Fit"
          : "Fair Fit";

  const reasons: string[] = [];
  if (distanceKm <= 6) {
    reasons.push(`Nearby (${distanceKm} km road)`);
  } else {
    reasons.push(`${distanceKm} km road distance`);
  }
  if (price >= 88) reasons.push("Great value vs. benchmark");
  if (grade >= 90) reasons.push(`High grade (${listing.condition})`);
  if (prefs.desiredQuantity && quantity >= 90) reasons.push("Ideal lot quantity");

  return {
    listingId: listing.id,
    totalScore,
    tier,
    distanceKm,
    breakdown: { distance, grade, price, quantity },
    reasons,
  };
}

export function rankListingsForBuyer<T extends MatchableListing>(
  listings: T[],
  prefs: BuyerPreferences = {}
): Array<T & { match: MatchResult }> {
  return listings
    .map((item) => ({
      ...item,
      match: scoreListingMatch(item, prefs),
    }))
    .sort((a, b) => b.match.totalScore - a.match.totalScore);
}
