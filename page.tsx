import Link from "next/link";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { getCartDetails } from "@/lib/cart";
import { formatCurrency } from "@/lib/format";
import { EmptyState } from "@/components/ui";
import { clearCart, placeOrder, removeFromCart, updateCartQuantity } from "@/app/actions";

type SearchParams = { error?: string };

export default async function CartPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const [cart, user, tables] = await Promise.all([
    getCartDetails(),
    getCurrentUser(),
    prisma.diningTable.findMany({ orderBy: { label: "asc" } }),
  ]);

  if (cart.lines.length === 0) {
    return (
      <div className="mx-auto max-w-2xl">
        <h1 className="mb-6 text-2xl font-semibold text-stone-900">Your cart</h1>
        <EmptyState
          title="Your cart is empty"
          description="Add a few dishes from the menu and they will show up here, ready to order."
          action={
            <Link href="/menu" className="btn-primary btn-sm">
              Browse the menu
            </Link>
          }
        />
      </div>
    );
  }

  const availableTables = tables.filter((table) => table.status !== "OCCUPIED");

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-stone-900">Your cart</h1>
          <p className="mt-1 text-sm text-stone-500">
            {cart.count} {cart.count === 1 ? "item" : "items"} ready to order
          </p>
        </div>
        <form action={clearCart}>
          <button type="submit" className="btn-secondary btn-sm">
            Clear cart
          </button>
        </form>
      </div>

      {params.error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {params.error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="card lg:col-span-3">
          <ul className="divide-y divide-stone-100">
            {cart.lines.map((line) => (
              <li key={line.itemId} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-stone-900">{line.name}</p>
                  <p className="text-xs text-stone-500">
                    {line.category} - {formatCurrency(line.unitPrice)} each
                  </p>
                  {!line.isAvailable ? <p className="mt-1 text-xs text-rose-600">Sold out</p> : null}
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1">
                    <form action={updateCartQuantity}>
                      <input type="hidden" name="itemId" value={line.itemId} />
                      <input type="hidden" name="delta" value={-1} />
                      <button type="submit" className="btn-secondary btn-sm h-8 w-8 px-0" aria-label="Decrease quantity">
                        -
                      </button>
                    </form>
                    <span className="w-8 text-center text-sm font-medium">{line.quantity}</span>
                    <form action={updateCartQuantity}>
                      <input type="hidden" name="itemId" value={line.itemId} />
                      <input type="hidden" name="delta" value={1} />
                      <button type="submit" className="btn-secondary btn-sm h-8 w-8 px-0" aria-label="Increase quantity">
                        +
                      </button>
                    </form>
                  </div>
                  <span className="w-20 text-right text-sm font-semibold text-stone-900">
                    {formatCurrency(line.lineTotal)}
                  </span>
                  <form action={removeFromCart}>
                    <input type="hidden" name="itemId" value={line.itemId} />
                    <button type="submit" className="text-xs font-medium text-stone-500 hover:text-rose-600">
                      Remove
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <section className="card h-fit p-5 lg:col-span-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">Order summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-stone-500">Subtotal</dt>
              <dd className="font-medium text-stone-900">{formatCurrency(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-stone-500">GST (5%)</dt>
              <dd className="font-medium text-stone-900">{formatCurrency(cart.tax)}</dd>
            </div>
            <div className="flex justify-between border-t border-stone-200 pt-3 text-base">
              <dt className="font-semibold text-stone-900">Total</dt>
              <dd className="font-semibold text-stone-900">{formatCurrency(cart.total)}</dd>
            </div>
          </dl>

          {user ? (
            <form action={placeOrder} className="mt-6 space-y-4">
              <div>
                <span className="label">How are you ordering?</span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { value: "DINE_IN", label: "Dine in" },
                    { value: "TAKEAWAY", label: "Takeaway" },
                    { value: "DELIVERY", label: "Delivery" },
                  ].map((option, index) => (
                    <label
                      key={option.value}
                      className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-stone-300 px-2 py-2 text-xs font-medium text-stone-700 has-[:checked]:border-brand-600 has-[:checked]:bg-brand-50 has-[:checked]:text-brand-800"
                    >
                      <input
                        type="radio"
                        name="orderType"
                        value={option.value}
                        defaultChecked={index === 0}
                        className="h-3 w-3"
                      />
                      {option.label}
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="label" htmlFor="tableId">
                  Table (dine in)
                </label>
                <select id="tableId" name="tableId" className="input" defaultValue="">
                  <option value="">No table selected</option>
                  {availableTables.map((table) => (
                    <option key={table.id} value={table.id}>
                      {table.label} - {table.zone} ({table.seats} seats)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="customerName">
                    Name
                  </label>
                  <input id="customerName" name="customerName" defaultValue={user.name} className="input" />
                </div>
                <div>
                  <label className="label" htmlFor="customerPhone">
                    Phone
                  </label>
                  <input
                    id="customerPhone"
                    name="customerPhone"
                    defaultValue={user.phone ?? ""}
                    placeholder="98400 12345"
                    className="input"
                  />
                </div>
              </div>

              <div>
                <label className="label" htmlFor="paymentMethod">
                  Payment method
                </label>
                <select id="paymentMethod" name="paymentMethod" className="input" defaultValue="UPI">
                  <option value="UPI">UPI (pay at counter)</option>
                  <option value="CARD">Card (pay at counter)</option>
                  <option value="CASH">Cash</option>
                </select>
                <p className="mt-1 text-xs text-stone-500">
                  No payment gateway is connected. The method is recorded with the order and staff mark it paid.
                </p>
              </div>

              <div>
                <label className="label" htmlFor="notes">
                  Kitchen notes
                </label>
                <textarea id="notes" name="notes" rows={2} className="input" placeholder="Less spicy, no onion..." />
              </div>

              <button type="submit" className="btn-primary w-full">
                Place order - {formatCurrency(cart.total)}
              </button>
            </form>
          ) : (
            <div className="mt-6 space-y-3">
              <p className="text-sm text-stone-600">Sign in to place this order.</p>
              <Link href="/login?next=%2Fcart" className="btn-primary w-full">
                Sign in
              </Link>
              <Link href="/register" className="btn-secondary w-full">
                Create an account
              </Link>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
