# ReLoop Handover

**Live URL:** <paste Vercel URL>
**Stack:** Next.js 16, TypeScript, Tailwind 4, Supabase, Vercel

## Done
Signup/login with roles, listing with photo, marketplace filters, reserve → accept/reject,
QR/code handover, certificate, impact dashboard, rule-based pricing, pooling UI (demo data)

## Routes (src/app)
/ , /login, /signup, /dashboard, /marketplace, /materials/new, /materials/[id],
/transport, /handover, /handover/verify, /certificate/[id], /impact
Shared: src/lib (Supabase clients, constants), src/components/PriceHint.tsx, src/proxy.ts

## Database (supabase/schema.sql, storage.sql; already run)
profiles, materials, reservations, transactions, transport_pools, handovers,
impact_records. RLS on all. Bucket: material-images.
Auth: email/password, email confirmation off.

## RPC contracts
- reserve_material(p_material uuid) → reservation id (buyer only)
- respond_reservation(p_reservation uuid, p_accept boolean) (seller only)
- verify_handover(p_reference text, p_code text) → transaction id (buyer only)

## Env (.env.local and Vercel)
NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

## Integration work
- Pooling: replace ORDERS in transport/page.tsx with real transactions; save to
  transport_pools and transactions.pool_id (needs new update policy/RPC)
- QR: works end to end; add in-app camera scanning if needed

## Known issues
- QR scan needs the buyer already logged in
- Sellers can edit their listing status directly; restrict before production
- Impact weights are assumed averages and totals are platform-wide
## Latest changes
- /choose: user picks Sell or Buy after every login/signup (run supabase/roles.sql)
- New dashboard and login/signup design