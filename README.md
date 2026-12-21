# Radhe EV – wholesale e-commerce (React + Node + PostgreSQL)

## Run locally
1. Start Postgres: `docker compose up -d` (start Docker Desktop first)
2. Backend:
   ```
   cd server
   npx prisma db push
   npm run seed        # admin@example.com / admin123 (dev only; set ADMIN_PASSWORD in .env to change) + sample parts + 3 startup kits
   npm run dev         # http://localhost:4000
   ```
3. Frontend: `cd client && npm run dev` → http://localhost:5173

## Features
- **Storefront (mobile-first):** bottom tab bar, slide-out menu, sticky add-to-cart / checkout bars, floating WhatsApp + call buttons, category tiles, startup kits (add whole kit), per-category rows, search (name, description, category, tags), filters (in stock, price) + sort, pack-size aware quantity steppers, product gallery, related products, breadcrumbs, SEO titles + JSON-LD.
- **Cart & checkout:** live price/stock re-check, minimum-order progress bar, undo remove / clear cart, send cart on WhatsApp, guest checkout, pickup or transport, state + pincode + optional GSTIN, order confirmation page.
- **Orders:** timeline + tracking number, track by order no. + phone, reorder, cancel while pending (stock returns), printable invoice.
- **Pages:** About, Contact, Complaint, Terms, Privacy (Terms/Privacy are drafts. Have the owner review them).
- **Admin (`/admin`):** dashboard with revenue chart + low stock + top products/customers; products (search/filter/sort/pagination, inline price & stock edit, bulk hide/show/popular/price %, image upload + gallery, CSV import/export); categories with images; orders (filters, tracking, notes, WhatsApp, invoice, cancel restocks); customers (search, orders, spend, block, roles); kits; contact/complaint inbox; store settings (minimum order, phones, hours, WhatsApp, catalog link).
- Uploaded images are stored in `server/uploads/` (git-ignored). Back this folder up, or move uploads to S3/Cloudinary for production.

## Structure
- `server/` Express API, Prisma schema (User, Category, Product, Order, OrderItem), JWT auth, admin routes
- `client/` Vite + React, storefront (home, catalog, product, cart, checkout, orders) and `/admin`

Change `JWT_SECRET` in `server/.env` and the seeded admin password before deploying.
