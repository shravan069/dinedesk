import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatCurrency } from "@/lib/format";
import { VegDot } from "@/components/ui";
import { addToCart } from "@/app/actions";

export default async function HomePage() {
  const featured = await prisma.menuItem.findMany({
    where: { isAvailable: true },
    include: { category: true },
    orderBy: { createdAt: "asc" },
    take: 6,
  });

  const [menuCount, tableCount, orderCount] = await Promise.all([
    prisma.menuItem.count({ where: { isAvailable: true } }),
    prisma.diningTable.count(),
    prisma.order.count(),
  ]);

  return (
    <div className="space-y-16">
      <section className="grid items-center gap-10 lg:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">
            Restaurant ordering platform
          </p>
          <h1 className="mt-3 text-4xl font-semibold leading-tight text-stone-900 sm:text-5xl">
            Order ahead, dine in, and watch every plate move.
          </h1>
          <p className="mt-4 max-w-xl text-base text-stone-600">
            DineDesk connects the dining room and the kitchen. Guests browse the live menu, place
            orders and reserve tables; the kitchen works a timed board; managers keep menus, tables
            and payments in one place.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/menu" className="btn-primary">
              Browse the menu
            </Link>
            <Link href="/reservations" className="btn-secondary">
              Reserve a table
            </Link>
          </div>
          <dl className="mt-9 grid max-w-md grid-cols-3 gap-4">
            {[
              { label: "Dishes on the menu", value: menuCount },
              { label: "Tables in the room", value: tableCount },
              { label: "Orders handled", value: orderCount },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-stone-200 bg-white px-3 py-3">
                <dt className="text-[11px] uppercase tracking-wide text-stone-500">{item.label}</dt>
                <dd className="mt-1 text-xl font-semibold text-stone-900">{item.value}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="card overflow-hidden">
          <div className="bg-brand-700 px-6 py-8 text-white">
            <p className="text-xs uppercase tracking-widest text-brand-100">Tonight&apos;s service</p>
            <p className="mt-2 text-2xl font-semibold">Tandoor, curry and filter coffee</p>
            <p className="mt-2 text-sm text-brand-100">
              Kitchen board live from 11:00. Average prep time 18 minutes.
            </p>
          </div>
          <div className="divide-y divide-stone-100">
            {[
              { title: "Browse", body: "Filter the menu by category and add dishes to your cart." },
              { title: "Order", body: "Pick dine-in, takeaway or delivery and place the order." },
              { title: "Track", body: "Follow the order from placed to served, live." },
            ].map((step, index) => (
              <div key={step.title} className="flex gap-3 px-6 py-4">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-semibold text-brand-700">
                  {index + 1}
                </span>
                <div>
                  <p className="text-sm font-medium text-stone-800">{step.title}</p>
                  <p className="text-sm text-stone-500">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between">
          <div>
            <h2 className="text-xl font-semibold text-stone-900">Popular right now</h2>
            <p className="mt-1 text-sm text-stone-500">Guest favourites from the current menu.</p>
          </div>
          <Link href="/menu" className="text-sm font-medium text-brand-700 hover:underline">
            Full menu
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {featured.map((item) => (
            <div key={item.id} className="card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <VegDot isVeg={item.isVegetarian} />
                    <h3 className="text-sm font-semibold text-stone-900">{item.name}</h3>
                  </div>
                  <span className="text-sm font-semibold text-stone-900">{formatCurrency(item.price)}</span>
                </div>
                <p className="mt-2 line-clamp-2 text-sm text-stone-500">{item.description}</p>
                <p className="mt-3 text-xs uppercase tracking-wide text-stone-400">{item.category.name}</p>
              </div>
              <form action={addToCart} className="mt-4">
                <input type="hidden" name="itemId" value={item.id} />
                <input type="hidden" name="returnTo" value="/" />
                <button type="submit" className="btn-secondary btn-sm w-full">
                  Add to cart
                </button>
              </form>
            </div>
          ))}
        </div>
      </section>

      <section className="card grid gap-6 p-8 sm:grid-cols-3">
        {[
          {
            title: "For guests",
            body: "Digital menu, cart, order tracking and table reservations in one place.",
          },
          {
            title: "For the kitchen",
            body: "A live board that moves tickets from placed to ready with timers on every order.",
          },
          {
            title: "For managers",
            body: "Menu, tables, staff, orders and payments, all from a single admin console.",
          },
        ].map((block) => (
          <div key={block.title}>
            <h3 className="text-sm font-semibold text-stone-900">{block.title}</h3>
            <p className="mt-2 text-sm text-stone-500">{block.body}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
