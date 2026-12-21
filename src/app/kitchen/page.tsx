import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { elapsedLabel, formatCurrency, formatTime, minutesSince } from "@/lib/format";
import { ORDER_STATUS_META, ORDER_TYPE_LABEL } from "@/lib/orders";
import { Badge } from "@/components/ui";
import { AutoRefresh } from "@/components/auto-refresh";
import { advanceOrder, cancelOrder } from "./actions";
import type { OrderStatus } from "@prisma/client";

const COLUMNS: { status: OrderStatus; title: string; hint: string }[] = [
  { status: "PLACED", title: "New tickets", hint: "Waiting to be started" },
  { status: "PREPARING", title: "On the pass", hint: "Being cooked" },
  { status: "READY", title: "Ready to serve", hint: "Pick up and run" },
];

const NEXT_LABEL: Partial<Record<OrderStatus, string>> = {
  PLACED: "Start preparing",
  PREPARING: "Mark ready",
  READY: "Mark served",
};

export default async function KitchenBoardPage() {
  await requireRole(["KITCHEN", "ADMIN"], "/kitchen");

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const [active, recent] = await Promise.all([
    prisma.order.findMany({
      where: { status: { in: ["PLACED", "PREPARING", "READY"] } },
      include: { items: true, table: true },
      orderBy: { placedAt: "asc" },
    }),
    prisma.order.findMany({
      where: { status: { in: ["SERVED", "COMPLETED"] }, placedAt: { gte: startOfDay } },
      include: { table: true },
      orderBy: { placedAt: "desc" },
      take: 6,
    }),
  ]);

  const overdue = active.filter((order) => minutesSince(order.placedAt) > order.estimatedMinutes).length;

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={10} />

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-stone-900">Kitchen board</h1>
          <p className="mt-1 text-sm text-stone-500">
            {active.length} open {active.length === 1 ? "ticket" : "tickets"}
            {overdue > 0 ? ` - ${overdue} past target time` : " - all inside target time"}
          </p>
        </div>
        <div className="flex gap-2 text-xs text-stone-500">
          <span className="rounded-full bg-white px-3 py-1.5 shadow-sm">Auto-refreshing every 10s</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {COLUMNS.map((column) => {
          const orders = active.filter((order) => order.status === column.status);
          return (
            <section key={column.status} className="rounded-xl bg-white/60 p-3">
              <div className="mb-3 flex items-center justify-between px-1">
                <div>
                  <h2 className="text-sm font-semibold text-stone-900">{column.title}</h2>
                  <p className="text-xs text-stone-500">{column.hint}</p>
                </div>
                <span className="rounded-full bg-stone-900 px-2 py-0.5 text-xs font-semibold text-white">
                  {orders.length}
                </span>
              </div>

              <div className="space-y-3">
                {orders.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-stone-300 px-3 py-8 text-center text-xs text-stone-400">
                    Nothing here
                  </p>
                ) : null}

                {orders.map((order) => {
                  const minutes = minutesSince(order.placedAt);
                  const late = minutes > order.estimatedMinutes;
                  return (
                    <article
                      key={order.id}
                      className={`card p-4 ${late ? "border-rose-300 ring-1 ring-rose-100" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-semibold text-stone-900">{order.orderNumber}</p>
                          <p className="text-xs text-stone-500">
                            {ORDER_TYPE_LABEL[order.orderType]}
                            {order.table ? ` - ${order.table.label}` : ""} - {order.customerName}
                          </p>
                        </div>
                        <Badge className={ORDER_STATUS_META[order.status].badge}>
                          {ORDER_STATUS_META[order.status].label}
                        </Badge>
                      </div>

                      <p className={`mt-2 text-xs font-medium ${late ? "text-rose-600" : "text-stone-500"}`}>
                        {elapsedLabel(order.placedAt)} - target {order.estimatedMinutes} min
                      </p>

                      <ul className="mt-3 space-y-1 border-t border-stone-100 pt-3 text-sm">
                        {order.items.map((item) => (
                          <li key={item.id} className="flex justify-between gap-2">
                            <span className="text-stone-700">
                              <span className="font-semibold">{item.quantity}x</span> {item.name}
                            </span>
                          </li>
                        ))}
                      </ul>

                      {order.notes ? (
                        <p className="mt-2 rounded-md bg-amber-50 px-2 py-1.5 text-xs text-amber-800">
                          Note: {order.notes}
                        </p>
                      ) : null}

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
                        <span className="text-xs text-stone-500">{formatCurrency(order.total)}</span>
                        <div className="flex gap-2">
                          {["PLACED", "PREPARING"].includes(order.status) ? (
                            <form action={cancelOrder}>
                              <input type="hidden" name="orderId" value={order.id} />
                              <input type="hidden" name="returnTo" value="/kitchen" />
                              <button type="submit" className="btn-secondary btn-sm">
                                Cancel
                              </button>
                            </form>
                          ) : null}
                          <form action={advanceOrder}>
                            <input type="hidden" name="orderId" value={order.id} />
                            <input type="hidden" name="returnTo" value="/kitchen" />
                            <button type="submit" className="btn-primary btn-sm">
                              {NEXT_LABEL[order.status]}
                            </button>
                          </form>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      <section className="card">
        <div className="border-b border-stone-100 px-5 py-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">Closed today</h2>
        </div>
        {recent.length === 0 ? (
          <p className="px-5 py-6 text-sm text-stone-500">No orders served yet today.</p>
        ) : (
          <ul className="divide-y divide-stone-100">
            {recent.map((order) => (
              <li key={order.id} className="flex items-center justify-between px-5 py-3 text-sm">
                <span className="text-stone-700">
                  {order.orderNumber}
                  {order.table ? ` - ${order.table.label}` : ""} - {order.customerName}
                </span>
                <span className="text-xs text-stone-500">
                  {ORDER_STATUS_META[order.status].label} - placed {formatTime(order.placedAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
