# ReLoop (`HLT-WM-09`) — Circular Construction Material Marketplace for Coimbatore

**Team BLACK PEARL · HyperLearningTech Winter Hackathon '26**  
**Live Deployment:** [https://reloop-dusky-xi.vercel.app](https://reloop-dusky-xi.vercel.app)

> **List it. Match it. Pool it. Prove it.**  
> ReLoop diverts surplus and salvaged Construction & Demolition (C&D) materials in Coimbatore away from roadside dumping and landfills through AI-assisted listing, smart Positive & Negative pricing, weighted local buyer matching, capacity-constrained transport pooling, and QR-verified Waste Diversion Certificates.

---

## 1. The Problem (`HLT-WM-09`)

Small-to-midsize residential and commercial construction sites across Coimbatore (**RS Puram, Peelamedu, Saravanampatti, Singanallur, Gandhipuram, Saravanampatti IT corridor**) discard tonnes of reusable tiles, bricks, doors, TMT steel offcuts, and demolition rubble every week:
- **Sellers** pay ~₹2,000 per load for informal dumping or let leftover surplus sit idle.
- **Small buyers & renovators** pay full virgin retail prices because local salvage supply is fragmented.
- **Solo transport kills unit economics** — hiring a dedicated Tata Ace or Bolero for a single 250 kg lot costs more than the salvaged material itself.
- **No verification trail** exists to prove C&D waste was genuinely reused or routed to the Pollachi Road C&D Recycling Plant.

---

## 2. The 6-Stage ReLoop Solution

| Stage | Feature | Key Innovation |
| :--- | :--- | :--- |
| **1. Fast Seller Listing** | Photo upload + **1-Line AI Smart Autofill** (`/materials/new`, `/api/ai/parse-listing`) | Parses free-form site notes into category, qty, unit, Grade A/B/C, Coimbatore locality, and price (Gemini Flash + instant deterministic fallback). |
| **2. Weighted Buyer Matching** | Browse, filter & **0–100 Match Score** (`/marketplace`, `/api/listings/[id]/matches`) | Ranks lots by `Road Distance (Haversine × 1.3) 35% + Grade 30% + Price Value 20% + Quantity Fit 15%`. |
| **3. Positive & Negative Pricing** | Fair retail benchmarks + **Subsidized Clearance** (`src/lib/pricing.ts`) | Grade A (70%) / Grade B (50%) benchmarks + **Negative Pricing (`-₹500` to `-₹1,000` haulage subsidy)** for Grade C rubble saving sellers 50–75% vs. ₹2,000 dumping. |
| **4. Transport Pooling (Killer Feature)** | Capacity-constrained clustering + **Coimbatore Route Map** (`/transport`, `/api/pool`) | Clusters nearby pickups onto one **Tata Ace (1,000 kg)** or **Bolero (1,500 kg)**, splitting fares proportionally by weight while showing **Fuel Cost, Buyer Savings, CO₂ avoided, and Driver Net Profit**. |
| **5. QR + OTP Handover** | Dual-party verification + **In-App Camera QR Scanner** (`/handover`, `/handover/verify`) | Seller displays QR + 6-digit OTP; buyer scans in-app or via phone camera (preserving `?ref=&code=` across login) to execute the atomic `verify_handover` RPC. |
| **6. Waste Diversion Certificate & Impact** | Printable PDF Certificate & Personal/Platform Analytics (`/certificate/[id]`, `/impact`) | Category-aware weight & CO₂e diversion factors (`Steel 1.85`, `Tiles 0.74`, `Bricks 0.24 kg CO₂e/kg`) + ₹ dumping fees avoided. |

---

## 3. System Architecture

```mermaid
flowchart LR
  User["Seller / Buyer Browser<br/>(Next.js 16 App Router + Tailwind v4)"]
  Proxy["Session Proxy<br/>(src/proxy.ts)"]
  API["Next.js Route Handlers & Server Actions<br/>/api/pool · /api/ai/parse-listing · /api/listings/[id]/matches"]
  Engines["Domain Engines (src/lib/)<br/>coimbatore · pricing · matcher · pooling · impact · parser"]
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
- **Backend & Database:** Supabase (PostgreSQL, Email/Password Auth via `@supabase/ssr`, Row Level Security on all 7 tables, `SECURITY DEFINER` RPC functions, Storage bucket `material-images`)
- **QR & AI:** `qrcode` (server-side QR PNG data URLs), Web `BarcodeDetector` in-app camera scanner, Gemini 2.0 Flash REST API with deterministic Coimbatore regex fallback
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

### Supabase Security & RPC Functions (`supabase/`)
Run SQL files in order on a fresh Supabase project:
1. `supabase/schema.sql` — 7 tables, RLS policies, `reserve_material`, `respond_reservation`, `verify_handover`.
2. `supabase/storage.sql` — `material-images` public bucket (5 MB limit, JPEG/PNG/WebP) with per-user upload policy.
3. `supabase/roles.sql` — Sell/Buy role switching (`profiles.role`) + self-reservation prevention.
4. `supabase/pooling_and_security.sql` — Column-level `UPDATE` restriction preventing sellers from mutating `materials.status` directly + `create_transport_pool` transactional RPC.

---

## 6. Local Setup & Testing

```bash
# 1. Install dependencies
npm ci

# 2. Configure environment variables (.env.local)
# NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
# NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<your-publishable-key>
# GEMINI_API_KEY=<optional-gemini-api-key>

# 3. Run unit test suite (pricing, matching, pooling, impact, parser)
npm test

# 4. Run development server (works in preview mode even without .env.local!)
npm run dev

# 5. Production build & lint check
npm run lint
npm run build
```

---

## 7. Team Contributions & Honest AI Disclosure

- **Shanmathi (`mathi1304` — Shift 1):** Next.js 16 + Tailwind v4 scaffold, ReLoop brand theme, Supabase schema/RLS/storage/RPCs, Auth + `/choose` Sell/Buy switcher, Seller & Buyer dashboards, listing upload, base marketplace, QR/OTP handover, certificate, impact dashboard, and Vercel deployment.
- **Joseph Vibhu (`josephvibhu` — Shift 2):** Coimbatore geo & Haversine × 1.3 road distance engine, Positive & Negative Pricing engine, Weighted Buyer Matching engine & API, real DB-backed Transport Pooling engine + interactive Coimbatore Route Map + `pooling_and_security.sql` migration, 1-Line AI Listing Parser API + autofill UX, QR phone-scan login redirect & in-app camera scanner, category-aware Impact & Certificate upgrade, code review hardening (error boundaries, safe server actions, guest browse vs. login-required gates), and unit test suite (`11/11` passing).
- **AI & Tooling Disclosure:** AI coding assistants were used during the 24-hour hackathon to accelerate TypeScript scaffolding, test writing, code review, and UI polish; all architecture decisions, Supabase RLS/RPC design, Coimbatore domain formulas, verification runs, and deployment checks were reviewed and executed by the team.
