# ReLoop Team Handover

**Live URL:** https://reloop-dusky-xi.vercel.app  
**Repo:** https://github.com/mathi1304/reloop  
**Stack:** Next.js 16.5, TypeScript, Tailwind 4, Supabase, Vercel

## Shift 1 Completed (Shanmathi · 10 PM – 4 AM)
- Auth (`/login`, `/signup`, `/choose` Sell/Buy switcher)
- Seller & Buyer dashboard (`/dashboard`)
- Material listing with photo upload + base `PriceHint`
- Marketplace filters, reservation & seller accept/reject RPCs
- QR + 6-digit code handover, certificate, impact dashboard
- Transport pooling demo UI, Supabase schema/RLS/storage/roles, initial Vercel deploy

## Shift 2 Completed (Joseph Vibhu · 4 AM – 10 AM)
- **Core Engines (`src/lib/`):** `coimbatore.ts` (12 localities + Haversine × 1.3), `pricing.ts` (Positive Grade A/B + Negative `-₹500` to `-₹1,000` Grade C clearance), `matcher.ts` (35/30/20/15 weighted 0–100 score), `pooling.ts` (Tata Ace 1,000 kg / Bolero 1,500 kg clustering & split economics), `impact.ts` (category-aware weight & CO₂e), `listing-parser.ts` (deterministic fallback parser)
- **Real Transport Pooling & Map:** Replaced hardcoded `ORDERS` with live Supabase `transactions`, added `POST/GET /api/pool`, interactive GPS-projected `CoimbatoreRouteMap`, and `AlgorithmExplainerModal`
- **Security & DB Migration (`supabase/pooling_and_security.sql`):**
  - Blocks sellers from editing `materials.status` directly (column-level `UPDATE` grant)
  - Adds `create_transport_pool(p_area, p_vehicle_cost, p_transaction_ids)` RPC to link `transactions.pool_id`
- **AI 1-Line Listing Autofill:** `POST /api/ai/parse-listing` (Gemini Flash + instant deterministic fallback) wired into `/materials/new` + upgraded `PriceHint`
- **QR Handover & Scanner:** Fixed phone-scan redirect (`/handover/verify?ref=&code=` → `/login?next=...` → back), added in-app `QrScanner` (`BarcodeDetector` + manual fallback), fixed double-checkmark bug, added 5-step progress stepper
- **Marketplace, Impact & Certificate Polish:** Match score badges & breakdowns on `/marketplace` and `/materials/[id]`, personal vs. platform totals on `/impact`, upgraded printable PDF `/certificate/[id]` with batch code + CO₂e + ₹ saved
- **Hardening & Tests:** Guest browsing allowed while listing/reserving/pooling/verifying require sign-in; branded `error.tsx` & `not-found.tsx`; safe Server Action error redirects; `11/11` unit tests (`npm test`); full `README.md`

## Action Needed After 9:00 AM (Shanmathi — 2 Minutes!)
1. **Run `supabase/pooling_and_security.sql`** once in Supabase SQL Editor (enables direct `transactions.pool_id` linking and locks `materials.status` from direct seller edits).
2. **Verify Vercel Deployment** at https://reloop-dusky-xi.vercel.app (redeploy from `main` if Vercel didn't auto-trigger for collaborator push).
3. *(Optional)* Add `GEMINI_API_KEY` in Vercel Environment Variables for live Gemini Flash parsing (deterministic fallback already works automatically without it).
4. Share `.env.local` values (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) for our final Shift 4 live E2E dry run!
