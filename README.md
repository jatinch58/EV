# Radhe EV – wholesale e-commerce (React + Node + PostgreSQL)

## Run locally
1. Start Postgres: `docker compose up -d` (start Docker Desktop first)
2. Backend:
   ```
   cd server
   npx prisma db push
   npm run seed        # admin@example.com / admin123 (dev only) + sample parts
   npm run dev         # http://localhost:4000
   ```
3. Frontend: `cd client && npm run dev` → http://localhost:5173

## Structure
- `server/` Express API, Prisma schema (User, Category, Product, Order, OrderItem), JWT auth, admin routes
- `client/` Vite + React, storefront (home, catalog, product, quote/cart, checkout, orders) and `/admin`

Change `JWT_SECRET` in `server/.env` and the seeded admin password before deploying.
