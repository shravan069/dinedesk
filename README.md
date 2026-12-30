# DineDesk
**Live Demo:** https://dinedesk-2lkq.onrender.com

A restaurant ordering and table management platform. Guests browse a live menu, order for dine-in, takeaway or delivery, track their order and reserve tables. The kitchen works a timed board, and managers keep the menu, floor plan, staff and payments in one console.

![DineDesk home page](docs/screenshots/home.jpg)

## Features

**Guests**
- Digital menu with categories, search, prices, prep times, vegetarian and spicy markers
- Cart with quantity controls, 5% GST, and dine-in / takeaway / delivery at checkout
- Live order tracking: placed, preparing, ready, served, completed, with timestamps and an estimated ready time
- Table reservations with party size, preferred table, notes, and cancellation while pending
- Account sign up and sign in; order history

**Kitchen**
- Three-column board: new tickets, on the pass, ready to serve
- Every ticket shows items, quantities, notes, elapsed time and the target prep time, and flags tickets past target in red
- One-click status transitions that stamp the time on the order and free the table when it is served
- Board refreshes every 10 seconds so the queue stays current

**Managers**
- Service overview: orders today, open tickets, money collected, tables occupied, latest orders, upcoming bookings, floor status
- Orders and payments: filter by status, record a payment (cash, card, UPI) with a reference
- Menu: add categories and dishes, mark dishes sold out and back, delete dishes that were never ordered
- Tables: add tables, change status, delete unused tables
- Reservations: confirm, seat, complete or cancel a booking
- Staff: create kitchen and manager accounts, disable and re-enable them

## Screenshots

| Kitchen board | Manager overview |
| --- | --- |
| ![Kitchen board](docs/screenshots/kitchen-board.jpg) | ![Admin overview](docs/screenshots/admin-overview.jpg) |

## Tech stack

- **Next.js 15** (App Router, server components, server actions)
- **TypeScript**
- **PostgreSQL** with **Prisma** (schema, migration, seed)
- **Tailwind CSS**
- **bcryptjs** for password hashing and an HMAC-signed session cookie for auth

## Roles and access

| Role | Can reach | Cannot reach |
| --- | --- | --- |
| Guest (customer) | menu, cart, own orders, reservations | kitchen board, admin console |
| Kitchen | kitchen board, guest menu | admin console |
| Manager (admin) | everything, including the kitchen board | - |

Access is enforced in three places: `src/middleware.ts` redirects unauthenticated visitors, each section layout calls `requireRole`, and every server action re-checks the role before it writes.

## Getting started

```bash
npm install
cp .env.example .env      # then edit DATABASE_URL and SESSION_SECRET
npx prisma migrate deploy # or `npx prisma migrate dev` while developing
npm run db:seed           # optional: sample menu, tables, staff and orders
npm run dev
```

The app runs on http://localhost:3000.

### Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string used by Prisma |
| `SESSION_SECRET` | Secret used to sign the session cookie |

### Demo accounts

Seeded accounts all use the password `Demo@1234`.

| Email | Role |
| --- | --- |
| `admin@dinedesk.dev` | Manager |
| `kitchen@dinedesk.dev` | Kitchen |
| `customer@dinedesk.dev` | Guest |

## Project structure

```
prisma/
  schema.prisma        data model
  seed.ts              sample menu, tables, staff, orders, reservations
  migrations/          initial SQL migration
src/
  app/
    (shop)/            guest pages: home, menu, cart, orders, reservations
    (auth)/            login, register
    kitchen/           kitchen board and its actions
    admin/             overview, orders, menu, tables, reservations, staff
    actions.ts         auth, cart, order and reservation server actions
  components/          shared UI, shop header, staff nav, auto refresh
  lib/                 prisma client, auth/session, cart cookie, formatting
  middleware.ts        route protection
```

## Data model

`User` (customer, kitchen or admin) owns `Order`s and `Reservation`s. An `Order` has `OrderItem`s, one `Payment`, and optionally a `DiningTable`. `MenuItem`s belong to `Category`s. `DiningTable` is shared by orders and reservations.

Order totals are stored on the order (subtotal, 5% tax, total) and each line keeps the price it was sold at, so changing a menu price never rewrites history.

## Limitations

These are deliberate for a demo build:

- **No payment gateway.** A payment record is created with the order as `PENDING` and staff mark it paid, recording the method and an optional reference. Nothing is charged.
- **No real-time push.** The kitchen board and order tracking poll (10s and 15s) rather than using websockets.
- **No email or SMS.** Reservation and order confirmations are shown in the UI only.
- **Single restaurant.** There is no multi-tenant or multi-branch model.
- **No image uploads.** Dishes are text and prices; there is no media storage.
- **Cart lives in a cookie.** It is per browser and cleared when the order is placed.
- **No rate limiting or audit log.** Auth and writes are not throttled.
