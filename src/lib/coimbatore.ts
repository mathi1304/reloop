export interface Locality {
  name: string;
  zone: string;
  lat: number;
  lng: number;
  isRecyclingHub?: boolean;
}

export const COIMBATORE_LOCALITIES: readonly Locality[] = [
  { name: "RS Puram", zone: "West-Central", lat: 11.0081, lng: 76.9525 },
  { name: "Peelamedu", zone: "East Corridor", lat: 11.0283, lng: 77.0273 },
  { name: "Saravanampatti", zone: "North IT Belt", lat: 11.0797, lng: 77.0028 },
  { name: "Singanallur", zone: "East Industrial", lat: 11.0018, lng: 77.0329 },
  { name: "Gandhipuram", zone: "Central Hub", lat: 11.0168, lng: 76.9674 },
  { name: "Saibaba Colony", zone: "North-West", lat: 11.0247, lng: 76.9438 },
  { name: "Race Course", zone: "Central", lat: 10.9985, lng: 76.9765 },
  { name: "Ukkadam", zone: "South", lat: 10.9902, lng: 76.9629 },
  { name: "Vadavalli", zone: "West", lat: 11.0242, lng: 76.9016 },
  { name: "Kalapatti", zone: "North-East", lat: 11.0615, lng: 77.0389 },
  { name: "Kuniamuthur", zone: "South-West", lat: 10.9676, lng: 76.9511 },
  {
    name: "Pollachi Road C&D Plant",
    zone: "South Recycling Hub",
    lat: 10.931,
    lng: 76.966,
    isRecyclingHub: true,
  },
] as const;

export const DEFAULT_LOCALITY: Locality = COIMBATORE_LOCALITIES[4]; // Gandhipuram

export const ROAD_CIRCUITY_FACTOR = 1.3;

const ALIASES: Record<string, string> = {
  "r.s. puram": "RS Puram",
  "r s puram": "RS Puram",
  rspuram: "RS Puram",
  peelamedu: "Peelamedu",
  "avinashi road": "Peelamedu",
  saravanampatti: "Saravanampatti",
  saravanampatty: "Saravanampatti",
  singanallur: "Singanallur",
  gandhipuram: "Gandhipuram",
  "saibaba colony": "Saibaba Colony",
  "race course": "Race Course",
  ukkadam: "Ukkadam",
  vadavalli: "Vadavalli",
  kalapatti: "Kalapatti",
  kuniamuthur: "Kuniamuthur",
  "pollachi road": "Pollachi Road C&D Plant",
  "c&d plant": "Pollachi Road C&D Plant",
};

export function findLocality(input?: string | null): Locality {
  if (!input) return DEFAULT_LOCALITY;
  const cleaned = input.trim().toLowerCase();
  if (!cleaned) return DEFAULT_LOCALITY;

  for (const loc of COIMBATORE_LOCALITIES) {
    if (cleaned.includes(loc.name.toLowerCase())) {
      return loc;
    }
  }

  for (const [alias, canonical] of Object.entries(ALIASES)) {
    if (cleaned.includes(alias)) {
      const found = COIMBATORE_LOCALITIES.find((l) => l.name === canonical);
      if (found) return found;
    }
  }

  return DEFAULT_LOCALITY;
}

export function haversineKm(
  a: Pick<Locality, "lat" | "lng">,
  b: Pick<Locality, "lat" | "lng">
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const h =
    sinDLat * sinDLat + Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

export function roadDistanceKm(
  fromLocation?: string | null,
  toLocation?: string | null
): number {
  const a = findLocality(fromLocation);
  const b = findLocality(toLocation);
  if (a.name === b.name) return 1.2; // intra-locality pickup estimate
  const straight = haversineKm(a, b);
  return Math.round(straight * ROAD_CIRCUITY_FACTOR * 10) / 10;
}

export function getRecyclingHub(): Locality {
  return (
    COIMBATORE_LOCALITIES.find((l) => l.isRecyclingHub) ??
    COIMBATORE_LOCALITIES[COIMBATORE_LOCALITIES.length - 1]
  );
}
