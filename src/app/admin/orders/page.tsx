import Link from "next/link";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { elapsedLabel, formatCurrency, formatDateTime } from "@/lib/format";
import { ORDER_STATUS_META, ORDER_TYPE_LABEL } from "@/lib/orders";
import { Badge } from "@/components/ui";
import { recordPayment } from "../actions";
import type { OrderStatus } from "@prisma/client";

type SearchParams = { status?: string };

const FILTERS = ["ALL", "PLACED", "PREPARING", "READY", "SERVED", "COMPLETED", "CANCELLED"] as const;

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole(["ADMIN"], "/admin/orders");

  const params = await searchParams;
  const active = params.status && FILTERS.includes(params.status as (typeof FILTERS)[number]) ? params.status : "ALL";

  const orders = await prisma.order.findMany({
    where: active === "ALL" ? {} : { status: active as OrderStatus },
    include: { items: true, table: true, payments: true, user: true },
    orderBy: { placedAt: "desc" },
    take: 40,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-stone-900">Orders &amp; payments</h1>
        <p className="mt-1 text-sm text-stone-500">
          Every order in the system. Payments are recorded here; no payment gateway is connected.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((filter) => (
          <Link
            key={filter}
            href={filter === "ALL" ? "/admin/orders" : `/admin/orders?status=${filter}`}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
              active === filter
                ? "bg-stone-900 text-white"
                : "border border-stone-300 bg-white text-stone-600 hover:bg-stone-100"
            }`}
          >
            {filter === "ALL" ? "All" : ORDER_STATUS_META[filter as OrderStatus].label}
          </Link>
        ))}
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-stone-100">
                <th className="th">Order</th>
                <th className="th">Customer</th>
                <th className="th">Items</th>
                <th className="th">Status</th>
                <th className="th">Payment</th>
                <th className="th text-right">Total</th>
                <th className="th">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {orders.length === 0 ? (
                <tr>
                  <td className="td text-stone-500" colSpan={7}>
                    No orders with that status.
                  </td>
                </tr>
              ) : null}
              {orders.map((order) => {
                const payment = order.payments[0];
                return (
                  <tr key={order.id}>
                    <td className="td">
                      <Link href={`/orders/${order.id}`} className="font-medium text-stone-900 hover:underline">
                        {order.orderNumber}
                      </Link>
                      <p className="text-xs text-stone-500">{formatDateTime(order.placedAt)}</p>
                      <p className="text-xs text-stone-400">
                        {ORDER_TYPE_LABEL[order.orderType]}
                        {order.table ? ` - ${order.table.label}` : ""}
                      </p>
                    </td>
                    <td className="td">
                      {order.customerName}
                      {order.customerPhone ? (
                        <p className="text-xs text-stone-500">{order.customerPhone}</p>
                      ) : null}
                    </td>
                    <td className="td text-xs text-stone-600">
                      {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
                    </td>
                    <td className="td">
                      <Badge className={ORDER_STATUS_META[order.status].badge}>
                        {ORDER_STATUS_META[order.status].label}
                      </Badge>
                      <p className="mt-1 text-xs text-stone-400">{elapsedLabel(order.placedAt)}</p>
                    </td>
                    <td className="td">
                      <Badge
                        className={
                          payment?.status === "PAID"
                            ? "bg-emerald-100 text-emerald-800"
                            : payment?.status === "REFUNDED"
                              ? "bg-stone-200 text-stone-700"
                              : "bg-amber-100 text-amber-800"
                        }
                      >
                        {payment?.status === "PAID"
                          ? `Paid - ${payment.method}`
                          : payment?.status === "REFUNDED"
                            ? "Refunded"
                            : `Due - ${payment?.method ?? "CASH"}`}
                      </Badge>
                      {payment?.reference ? (
                        <p className="mt-1 text-xs text-stone-400">Ref {payment.reference}</p>
                      ) : null}
                    </td>
                    <td className="td text-right font-medium">{formatCurrency(order.total)}</td>
                    <td className="td">
                      {payment && payment.status !== "PAID" && order.status !== "CANCELLED" ? (
                        <form action={recordPayment} className="flex flex-col gap-1">
                          <input type="hidden" name="orderId" value={order.id} />
                          <input type="hidden" name="returnTo" value="/admin/orders" />
                          <div className="flex gap-1">
                            <select name="method" className="input py-1 text-xs" defaultValue={payment.method}>
                              <option value="CASH">Cash</option>
                              <option value="CARD">Card</option>
                              <option value="UPI">UPI</option>
                            </select>
                            <input
                              name="reference"
                              placeholder="Ref"
                              className="input w-20 py-1 text-xs"
                              aria-label="Payment reference"
                            />
                          </div>
                          <button type="submit" className="btn-primary btn-sm">
                            Mark paid
                          </button>
                        </form>
                      ) : (
                        <span className="text-xs text-stone-400">
                          {payment?.status === "PAID" && payment.paidAt
                            ? `Paid ${formatDateTime(payment.paidAt)}`
                            : "-"}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
