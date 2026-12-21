import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatCurrency, elapsedLabel } from "@/lib/format";
import { ORDER_STATUS_META, ORDER_TYPE_LABEL } from "@/lib/orders";
import { Badge, EmptyState } from "@/components/ui";

export default async function MyOrdersPage() {
  const user = await requireUser("/orders");

  const orders = await prisma.order.findMany({
    where: { userId: user.id },
    include: { items: true, table: true, payments: true },
    orderBy: { placedAt: "desc" },
    take: 30,
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-stone-900">My orders</h1>
        <p className="mt-1 text-sm text-stone-500">Every order you have placed, newest first.</p>
      </div>

      {orders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Once you place an order it will appear here with live status and payment details."
          action={
            <Link href="/menu" className="btn-primary btn-sm">
              Browse the menu
            </Link>
          }
        />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            const payment = order.payments[0];
            return (
              <Link key={order.id} href={`/orders/${order.id}`} className="card block p-5 transition hover:shadow-md">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-stone-900">{order.orderNumber}</p>
                    <p className="text-xs text-stone-500">
                      {ORDER_TYPE_LABEL[order.orderType]}
                      {order.table ? ` - Table ${order.table.label}` : ""} - {elapsedLabel(order.placedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={meta.badge}>{meta.label}</Badge>
                    <Badge
                      className={
                        payment?.status === "PAID"
                          ? "bg-emerald-100 text-emerald-800"
                          : payment?.status === "REFUNDED"
                            ? "bg-stone-200 text-stone-700"
                            : "bg-amber-100 text-amber-800"
                      }
                    >
                      {payment?.status === "PAID" ? "Paid" : payment?.status === "REFUNDED" ? "Refunded" : "Payment due"}
                    </Badge>
                    <span className="text-sm font-semibold text-stone-900">{formatCurrency(order.total)}</span>
                  </div>
                </div>
                <p className="mt-2 line-clamp-1 text-sm text-stone-500">
                  {order.items.map((item) => `${item.quantity} x ${item.name}`).join(", ")}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
