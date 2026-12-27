# ReLoop Team Handover & Final Freeze Checklist

**Live URL:** https://reloop-dusky-xi.vercel.app  
**Repo:** https://github.com/mathi1304/reloop  
**Stack:** Next.js 16.5, TypeScript, Tailwind 4, Leaflet + OpenStreetMap, Supabase, Vercel

## Completed Across Shifts 1–4
- **Shift 1 (Shanmathi):** Auth (`/login`, `/signup`, `/choose`), dashboards, photo listings, marketplace, reservation RPCs, QR/OTP handover, certificate, impact base, Supabase schema/RLS/storage/roles, Vercel deploy.
- **Shift 2 (Joseph Vibhu):** Coimbatore geo & Haversine × 1.3, Positive/Negative Pricing engine, 0–100 Weighted Buyer Matching + API, real DB-backed Transport Pooling + `/api/pool` + `supabase/pooling_and_security.sql`, 1-Line AI Listing Autofill (`/api/ai/parse-listing`), QR phone-scan `?next=` redirect + in-app camera scanner, category-aware Impact & Certificate upgrade, Algorithm Explainer Modal, unit tests, `README.md`.
- **Shift 3 (Shanmathi):** Live Leaflet/OpenStreetMap street map on `/transport`, marketplace category chips & sort toggles, `/history` order history, `/how-it-works`, WhatsApp Share & Copy Link, loading skeletons, `/impact/export` CSV report.
- **Shift 4 (Joseph Vibhu):**
  - Fixed `src/proxy.ts` so guests can browse `/materials/[id]` (and WhatsApp shared links work without forced signup redirect) while `/materials/new`, `/dashboard`, `/history`, `/handover`, `/impact`, `/choose` redirect cleanly to `/login?next=...`
  - Added `?next=` redirect preservation to `/signup` too
  - Fixed empty/undefined query params on `/marketplace` category & sort chips and enabled local preview detail pages
  - Hardened `CoimbatoreRouteMap.tsx` against React StrictMode Leaflet double-init + added map legend & `invalidateSize()`
  - Hardened `ShareButtons.tsx` clipboard fallback, `/history` zero-env guard + weight display, and enriched `/impact/export` CSV with category-aware `Weight (kg)`, `CO2e Saved (kg)`, `Dumping Saved (INR)`, and totals row
  - Polished `/how-it-works`, `NavLinks.tsx` (active route highlight + guest "How it works"), and `/dashboard` sidebar formatting
  - Expanded automated unit tests to `13/13` passing (`tests/csv-and-routes.test.ts`) and updated `README.md`

## Final Pre-Freeze Live Checks (Before 9:50 PM IST)
1. Confirm `supabase/pooling_and_security.sql` has been executed once in Supabase SQL Editor.
2. Confirm latest `main` is deployed cleanly on https://reloop-dusky-xi.vercel.app.
3. Run 5-minute live demo dry-run:
   - Browse `/marketplace` (logged out) → click card → view Match Score & WhatsApp Share → Sign in
   - Seller `/materials/new` → click 1-line AI sample → publish listing
   - Buyer reserves → Seller accepts on `/dashboard` → `/transport` Leaflet pooling → `/handover` QR + OTP → `/certificate/[id]` Print PDF → `/impact` CSV download
4. **Hard Freeze at 9:50 PM IST** (no commits after freeze).
