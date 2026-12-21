import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { formatCurrency, elapsedLabel, formatTime } from "@/lib/format";
import { ORDER_STATUS_META, ORDER_TYPE_LABEL, RESERVATION_STATUS_META, TABLE_STATUS_META } from "@/lib/orders";
import { Badge, StatCard } from "@/components/ui";
import { AutoRefresh } from "@/components/auto-refresh";

export default async function AdminOverviewPage() {
  await requireRole(["ADMIN"], "/admin");

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  const [ordersToday, openOrders, paidToday, tables, upcoming, recentOrders] = await Promise.all([
    prisma.order.count({ where: { placedAt: { gte: startOfDay, lt: endOfDay } } }),
    prisma.order.count({ where: { status: { in: ["PLACED", "PREPARING", "READY"] } } }),
    prisma.payment.findMany({
      where: { status: "PAID", paidAt: { gte: startOfDay, lt: endOfDay } },
      select: { amount: true },
    }),
    prisma.diningTable.findMany({ orderBy: { label: "asc" } }),
    prisma.reservation.findMany({
      where: { reservedFor: { gte: startOfDay }, status: { in: ["PENDING", "CONFIRMED"] } },
      include: { table: true },
      orderBy: { reservedFor: "asc" },
      take: 5,
    }),
    prisma.order.findMany({
      include: { table: true, payments: true },
      orderBy: { placedAt: "desc" },
      take: 8,
    }),
  ]);

  const revenue = paidToday.reduce((sum, payment) => sum + Number(payment.amount), 0);
  const occupied = tables.filter((table) => table.status === "OCCUPIED").length;

  return (
    <div className="space-y-6">
      <AutoRefresh seconds={30} />

      <div>
        <h1 className="text-2xl font-semibold text-stone-900">Service overview</h1>
        <p className="mt-1 text-sm text-stone-500">Today at a glance, updated live from the floor.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Orders today" value={ordersToday} hint="All channels" href="/admin/orders" />
        <StatCard label="Open tickets" value={openOrders} hint="Placed, preparing or ready" href="/kitchen" />
        <StatCard label="Collected today" value={formatCurrency(revenue)} hint="Payments marked paid" href="/admin/orders" />
        <StatCard
          label="Tables occupied"
          value={`${occupied} / ${tables.length}`}
          hint="Live floor status"
          href="/admin/tables"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">Latest orders</h2>
            <Link href="/admin/orders" className="text-xs font-medium text-brand-700 hover:underline">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-100">
                  <th className="th">Order</th>
                  <th className="th">Type</th>
                  <th className="th">Status</th>
                  <th className="th">Payment</th>
                  <th className="th text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {recentOrders.map((order) => (
                  <tr key={order.id}>
                    <td className="td">
                      <Link href={`/orders/${order.id}`} className="font-medium text-stone-900 hover:underline">
                        {order.orderNumber}
                      </Link>
                      <p className="text-xs text-stone-500">{elapsedLabel(order.placedAt)}</p>
                    </td>
                    <td className="td">
                      {ORDER_TYPE_LABEL[order.orderType]}
                      {order.table ? ` - ${order.table.label}` : ""}
                    </td>
                    <td className="td">
                      <Badge className={ORDER_STATUS_META[order.status].badge}>
                        {ORDER_STATUS_META[order.status].label}
                      </Badge>
                    </td>
                    <td className="td">
                      <Badge
                        className={
                          order.payments[0]?.status === "PAID"
                            ? "bg-emerald-100 text-emerald-800"
                            : order.payments[0]?.status === "REFUNDED"
                              ? "bg-stone-200 text-stone-700"
                              : "bg-amber-100 text-amber-800"
                        }
                      >
                        {order.payments[0]?.status === "PAID"
                          ? "Paid"
                          : order.payments[0]?.status === "REFUNDED"
                            ? "Refunded"
                            : "Due"}
                      </Badge>
                    </td>
                    <td className="td text-right font-medium">{formatCurrency(order.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="space-y-6">
          <section className="card">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">Upcoming bookings</h2>
              <Link href="/admin/reservations" className="text-xs font-medium text-brand-700 hover:underline">
                Manage
              </Link>
            </div>
            {upcoming.length === 0 ? (
              <p className="px-5 py-6 text-sm text-stone-500">No bookings on the book.</p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {upcoming.map((reservation) => (
                  <li key={reservation.id} className="px-5 py-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-medium text-stone-900">{reservation.customerName}</p>
                      <Badge className={RESERVATION_STATUS_META[reservation.status].badge}>
                        {RESERVATION_STATUS_META[reservation.status].label}
                      </Badge>
                    </div>
                    <p className="text-xs text-stone-500">
                      {formatTime(reservation.reservedFor)} - {reservation.partySize} guests
                      {reservation.table ? ` - ${reservation.table.label}` : ""}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card">
            <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">Floor</h2>
              <Link href="/admin/tables" className="text-xs font-medium text-brand-700 hover:underline">
                Edit
              </Link>
            </div>
            <ul className="grid grid-cols-2 gap-2 p-4">
              {tables.map((table) => (
                <li key={table.id} className="rounded-lg border border-stone-200 px-3 py-2">
                  <p className="text-sm font-semibold text-stone-900">{table.label}</p>
                  <p className="text-xs text-stone-500">
                    {table.zone} - {table.seats} seats
                  </p>
                  <Badge className={`${TABLE_STATUS_META[table.status].badge} mt-1`}>
                    {TABLE_STATUS_META[table.status].label}
                  </Badge>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
