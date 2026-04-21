# Shop OMS — E-commerce Order Management System

A full-stack e-commerce + admin OMS built on the Replit pnpm monorepo.

## Stack

- **Frontend** (`artifacts/shop`) — React + Vite + Tailwind + shadcn/ui + wouter + TanStack Query + Recharts.
- **Backend** (`artifacts/api-server`) — Express + Drizzle ORM (PostgreSQL) + JWT (bcryptjs).
- **Shared** (`lib/`):
  - `lib/api-spec` — OpenAPI 3 spec (single source of truth).
  - `lib/api-zod` — generated Zod schemas (server validation).
  - `lib/api-client-react` — generated React Query hooks (frontend).
  - `lib/db` — Drizzle schema + DB client.

## Modules

- **Auth** — register / login / me, JWT in `Authorization: Bearer …` header. Frontend stores token in `localStorage` and registers an auth getter via `setAuthTokenGetter`.
- **Products** — full CRUD (admin), public list with search / category filter / price range / sort / pagination, categories endpoint.
- **Cart** — DB-backed for logged-in users (`cart_items` table) with localStorage fallback for guests; merges on login.
- **Orders** — place from cart (snapshots line items as JSONB), list mine, get one, cancel (pending/confirmed only). Statuses: pending → confirmed → shipped → delivered, plus cancelled.
- **Admin** — orders list (filter by status, search by user), update order status, users list, dashboard (KPIs, revenue by day, status breakdown, top products, recent orders).
- **Notifications** — created on order placement, cancellation, and admin status updates; mark all read.

## Demo credentials (seeded)

- **Admin** — `admin@shop.dev` / `admin1234`
- **Customer** — `demo@shop.dev` / `demo1234`

10 products are seeded with generated images stored in `artifacts/shop/public/products/`.

## Local commands

- Push DB schema: `pnpm --filter @workspace/db run push`
- Reseed DB: `pnpm dlx tsx artifacts/api-server/src/seed.ts`
- Regenerate API client + Zod: `pnpm --filter @workspace/api-spec run codegen`
- Typecheck: `pnpm --filter @workspace/shop exec tsc --noEmit` and `pnpm --filter @workspace/api-server exec tsc --noEmit`

## Notes

- JWT signing key falls back to `JWT_SECRET` → `SESSION_SECRET` → dev string.
- After editing schemas under `lib/db/src/schema`, rebuild declarations with `pnpm --filter @workspace/db exec tsc -b` so dependents pick up the new types.
