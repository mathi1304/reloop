# ReLoop (`HLT-WM-09`) — Circular Construction Material Marketplace for Coimbatore

**Team BLACK PEARL · HyperLearningTech Winter Hackathon '26**  
**Live Deployment:** [https://reloop-dusky-xi.vercel.app](https://reloop-dusky-xi.vercel.app)

> **List it. Match it. Pool it. Prove it.**  
> ReLoop diverts surplus and salvaged Construction & Demolition (C&D) materials in Coimbatore away from roadside dumping and landfills through AI-assisted listing, smart Positive & Negative pricing, weighted local buyer matching, capacity-constrained transport pooling on a live Coimbatore OpenStreetMap, QR-verified handovers, and downloadable Waste Diversion Certificates & CSV Impact Reports.

---

## 1. The Problem (`HLT-WM-09`)

Small-to-midsize residential and commercial construction sites across Coimbatore (**RS Puram, Peelamedu, Saravanampatti, Singanallur, Gandhipuram, Ukkadam, Vadavalli**) discard tonnes of reusable tiles, bricks, doors, TMT steel offcuts, and demolition rubble every week:
- **Sellers** pay ~₹2,000 per load for informal dumping or let leftover surplus sit idle.
- **Small buyers & renovators** pay full virgin retail prices because local salvage supply is fragmented.
- **Solo transport kills unit economics** — hiring a dedicated Tata Ace or Bolero for a single 250 kg lot costs more than the salvaged material itself.
- **No verification trail** exists to prove C&D waste was genuinely reused or routed to the **Pollachi Road C&D Recycling Plant**.

---

## 2. Complete 6-Stage Solution

| Stage | Route(s) | Key Capability |
| :--- | :--- | :--- |
| **1. Fast Seller Listing** | `/materials/new`, `/api/ai/parse-listing` | Photo upload to Supabase Storage + **1-Line AI Smart Autofill** (Gemini 2.0 Flash + instant deterministic fallback) classifying category, qty, unit, Grade A/B/C, and Coimbatore locality. |
| **2. Weighted Buyer Matching** | `/marketplace`, `/materials/[id]`, `/api/listings/[id]/matches` | Ranks listings **0–100** (`Road Distance 35% + Grade 30% + Price Value 20% + Qty Fit 15%`), category filter chips, Best Match / Lowest Price / Nearest sorting, and WhatsApp Share + Copy Link. |
| **3. Positive & Negative Pricing** | `src/lib/pricing.ts`, `PriceHint.tsx` | Grade A (70%) / Grade B (50%) virgin benchmarks + **Negative Pricing (`-₹500` to `-₹1,000` haulage subsidy)** for Grade C rubble saving 50–75% vs. ₹2,000 dumping. |
| **4. Transport Pooling (Killer Feature)** | `/transport`, `/api/pool`, `CoimbatoreRouteMap.tsx` | Clusters nearby pickups onto **Tata Ace (1,000 kg)** or **Bolero (1,500 kg)** on a live **Leaflet / OpenStreetMap Coimbatore street map**, computing proportional weight splits, fuel cost, CO₂ avoided, and **Driver Net Profit**. |
| **5. QR + OTP Handover** | `/handover`, `/handover/verify`, `/history` | Dual-party QR pass + 6-digit OTP, **In-App Camera QR Scanner** (`BarcodeDetector` + manual fallback), login-preserving phone QR scan (`/login?next=...`), 5-step stepper, and filterable Order History. |
| **6. Waste Diversion Certificate & CSV** | `/certificate/[id]`, `/impact`, `/impact/export` | Printable PDF Waste Diversion Certificate, Personal vs. Coimbatore Platform analytics using category-specific CO₂e factors, and formula-injection-safe **CSV Impact Report Export**. |

---

## 3. System Architecture

```mermaid
flowchart LR
  User["Seller / Buyer Browser<br/>(Next.js 16 App Router + Tailwind v4 + Leaflet OSM)"]
  Proxy["Session & Route Proxy<br/>(src/proxy.ts)"]
  API["Route Handlers & Server Actions<br/>/api/pool · /api/ai/parse-listing · /api/listings/[id]/matches · /impact/export"]
  Engines["Domain Engines (src/lib/)<br/>coimbatore · pricing · matcher · pooling · impact · parser · csv"]
  DB["Supabase Postgres + RLS + Security Definer RPCs<br/>profiles · materials · reservations · transactions · transport_pools · handovers · impact_records"]
  Storage["Supabase Storage<br/>(material-images bucket)"]
  AI["Gemini 2.0 Flash API<br/>(with deterministic fallback)"]

  User --> Proxy --> API
  API --> Engines
  API --> DB
  User --> Storage
  API -.optional.-> AI
```

---

## 4. Tech Stack

- **Frontend & Full-Stack Framework:** Next.js `16.5.3` (App Router, Turbopack, Server Actions, `src/proxy.ts`), React `19.3`, TypeScript `5`, Tailwind CSS `4`, `lucide-react`
- **Maps & QR:** `leaflet` + OpenStreetMap tiles (Coimbatore street map), `qrcode` (server-side QR generation), Web `BarcodeDetector` in-app camera scanner
- **Backend & Database:** Supabase (PostgreSQL, Email/Password Auth via `@supabase/ssr`, Row Level Security on all 7 tables, `SECURITY DEFINER` RPCs, Storage bucket `material-images`)
- **AI:** Gemini 2.0 Flash REST API with deterministic Coimbatore regex fallback
- **Testing & Hosting:** Node.js built-in test runner (`node --test`), Vercel production deployment

---

## 5. API & Database RPC Contract

### HTTP Route Handlers
| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/ai/parse-listing` | `POST` | Parses 1-line text into structured listing fields + Positive/Negative pricing suggestion. |
| `/api/listings/[id]/matches` | `GET` | Computes 0–100 weighted match score breakdown & smart pricing benchmark for a listing. |
| `/api/pool` | `GET` | Returns eligible unpooled transactions, Coimbatore clusters (`tata_ace` / `bolero`), and saved pools. |
| `/api/pool` | `POST` | Validates truck payload capacity, persists pool via `create_transport_pool` RPC, and links `transactions.pool_id`. |
| `/impact/export` | `GET` | Exports authenticated user's orders + category-aware weight, CO₂e, and dumping savings as a sanitized CSV report. |

### Supabase SQL Execution Order (`supabase/`)
1. `supabase/schema.sql` — 7 tables, RLS policies, `reserve_material`, `respond_reservation`, `verify_handover`.
2. `supabase/storage.sql` — `material-images` public bucket (5 MB limit, JPEG/PNG/WebP) with per-user upload policy.
3. `supabase/roles.sql` — Sell/Buy role switching (`profiles.role`) + self-reservation prevention.
4. `supabase/pooling_and_security.sql` — Column-level `UPDATE` restriction preventing sellers from mutating `materials.status` directly + `create_transport_pool` transactional RPC.

---

## 6. Local Setup & Verification

```bash
# 1. Install dependencies
npm ci

# 2. Configure environment variables (.env.local)
# NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
# NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>
# GEMINI_API_KEY=<optional-gemini-api-key>

# 3. Run automated unit test suite (13 tests: pricing, matching, pooling, impact, parser, CSV security)
npm test

# 4. Run development server (works in preview mode even without .env.local!)
npm run dev

# 5. Production lint & build verification
npm run lint
npm run build
```

---

## 7. Team Contributions & Honest AI Disclosure

- **Shanmathi (`mathi1304` — Shifts 1 & 3):** Next.js 16 + Tailwind v4 scaffold, ReLoop brand theme, Supabase schema/RLS/storage/roles/RPCs, Auth + `/choose` Sell/Buy switcher, Seller & Buyer dashboards, photo upload listings, Leaflet OpenStreetMap street map upgrade, marketplace category chips & sorting, `/history`, `/how-it-works`, WhatsApp Share buttons, loading skeletons, CSV export base, and Vercel deployment.
- **Joseph Vibhu (`josephvibhu` — Shifts 2 & 4):** Coimbatore geo (`Haversine × 1.3`), Positive & Negative Pricing engine, Weighted Buyer Matching engine & API, Transport Pooling engine + DB-backed `/api/pool` + `pooling_and_security.sql` security migration, 1-Line AI Listing Parser API + autofill UX, QR phone-scan login redirect & in-app camera scanner, category-aware Impact & Certificate upgrades, Algorithm Explainer Modal, CSV impact enrichment & formula-injection tests, auth/error-boundary hardening, and automated test suite (`13/13` passing).
- **AI & Tooling Disclosure:** AI coding assistants were used during the 24-hour hackathon to accelerate TypeScript scaffolding, test writing, code review, and UI polish; all architecture decisions, Supabase RLS/RPC design, Coimbatore domain formulas, verification runs, and deployment checks were reviewed and executed by the team.
