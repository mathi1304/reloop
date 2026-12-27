import type { MatchableListing } from "./matcher";

export type MaterialRecord = MatchableListing & {
  image_url: string | null;
  description: string | null;
  status: string;
};

export const LOCAL_PREVIEW_MATERIALS: MaterialRecord[] = [
  {
    id: "preview-tiles",
    title: "Unused Vitrified Floor Tiles (600x600mm)",
    category: "Tiles",
    condition: "new",
    price: 44,
    quantity: 180,
    unit: "sq.ft",
    location: "RS Puram",
    image_url: null,
    description: "Unopened boxes left over from residential handover in RS Puram.",
    status: "available",
  },
  {
    id: "preview-bricks",
    title: "Salvaged Chamber Red Bricks",
    category: "Bricks & Blocks",
    condition: "good",
    price: 6,
    quantity: 500,
    unit: "pieces",
    location: "Peelamedu",
    image_url: null,
    description: "Cleanly stacked bricks from compound wall remodel near Avinashi Road.",
    status: "available",
  },
  {
    id: "preview-rubble",
    title: "Demolition Brick Rubble (Subsidized Clearance)",
    category: "Bricks & Blocks",
    condition: "fair",
    price: 0,
    quantity: 450,
    unit: "pieces",
    location: "Singanallur",
    image_url: null,
    description: "Grade C rubble lot for landfill-free road/fill reuse or Pollachi Rd C&D Plant.",
    status: "available",
  },
  {
    id: "preview-steel",
    title: "12mm TMT Steel Rebar Surplus",
    category: "Steel",
    condition: "good",
    price: 46,
    quantity: 220,
    unit: "kg",
    location: "Saravanampatti",
    image_url: null,
    description: "Straight surplus lengths from commercial slab pouring in Saravanampatti.",
    status: "available",
  },
];
