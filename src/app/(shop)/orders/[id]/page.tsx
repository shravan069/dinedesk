import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatCurrency, formatDateTime, formatTime, minutesSince } from "@/lib/format";
import { ORDER_FLOW, ORDER_STATUS_META, ORDER_TYPE_LABEL } from "@/lib/orders";
import { Badge } from "@/components/ui";
import { AutoRefresh } from "@/components/auto-refresh";
import { cancelMyOrder } from "@/app/actions";

type Params = { id: string };
type SearchParams = { placed?: string; error?: string };

export default async function OrderTrackingPage({
  params,
  searchParams,
}: {
  params: Promise<Params>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ id }, query, user] = await Promise.all([params, searchParams, getCurrentUser()]);
  if (!user) redirect(`/login?next=${encodeURIComponent(`/orders/${id}`)}`);

  const order = await prisma.order.findUnique({
    where: { id },
    include: { items: true, table: true, payments: { orderBy: { createdAt: "desc" } }, user: true },
  });

  if (!order) notFound();

  const isStaff = user.role === "ADMIN" || user.role === "KITCHEN";
  if (!isStaff && order.userId !== user.id) {
    redirect("/forbidden");
  }

  const meta = ORDER_STATUS_META[order.status];
  const payment = order.payments[0];
  const flowIndex = ORDER_FLOW.indexOf(order.status);
  const timestamps: Record<string, Date | null> = {
    PLACED: order.placedAt,
    PREPARING: order.acceptedAt,
    READY: order.readyAt,
    SERVED: order.servedAt,
    COMPLETED: order.completedAt,
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <AutoRefresh seconds={15} />

      {query.placed ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Order placed. The kitchen has it and will start on it shortly.
        </div>
      ) : null}

      {query.error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {query.error}
        </div>
      ) : null}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">Order tracking</p>
          <h1 className="mt-1 text-2xl font-semibold text-stone-900">{order.orderNumber}</h1>
          <p className="mt-1 text-sm text-stone-500">
            {ORDER_TYPE_LABEL[order.orderType]}
            {order.table ? ` - Table ${order.table.label} (${order.table.zone})` : ""} - placed{" "}
            {formatDateTime(order.placedAt)}
          </p>
        </div>
        <Badge className={`${meta.badge} text-sm`}>{meta.label}</Badge>
      </div>

      <section className="card p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">Progress</h2>
          {order.status !== "CANCELLED" && order.status !== "COMPLETED" ? (
            <p className="text-xs text-stone-500">
              Estimated ready in about {Math.max(0, order.estimatedMinutes - minutesSince(order.placedAt))} min
            </p>
          ) : null}
        </div>

        {order.status === "CANCELLED" ? (
          <p className="mt-4 rounded-lg bg-rose-50 px-4 py-3 text-sm text-rose-700">
            This order was cancelled at {order.cancelledAt ? formatTime(order.cancelledAt) : "an earlier time"}.
          </p>
        ) : (
          <ol className="mt-5 grid gap-3 sm:grid-cols-5">
            {ORDER_FLOW.map((status, index) => {
              const reached = index <= flowIndex;
              const stamp = timestamps[status];
              return (
                <li key={status} className="flex flex-col gap-2">
                  <div className={`h-1.5 rounded-full ${reached ? "bg-brand-600" : "bg-stone-200"}`} />
                  <p className={`text-xs font-semibold ${reached ? "text-stone-900" : "text-stone-400"}`}>
                    {ORDER_STATUS_META[status].label}
                  </p>
                  <p className="text-[11px] text-stone-500">{stamp ? formatTime(stamp) : "-"}</p>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      <section className="card">
        <div className="border-b border-stone-100 px-5 py-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">Items</h2>
        </div>
        <ul className="divide-y divide-stone-100">
          {order.items.map((item) => (
            <li key={item.id} className="flex items-center justify-between px-5 py-3 text-sm">
              <span className="text-stone-700">
                <span className="font-medium text-stone-900">{item.quantity} x</span> {item.name}
              </span>
              <span className="text-stone-900">{formatCurrency(item.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="space-y-2 border-t border-stone-100 px-5 py-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-stone-500">Subtotal</dt>
            <dd>{formatCurrency(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-stone-500">GST (5%)</dt>
            <dd>{formatCurrency(order.taxAmount)}</dd>
          </div>
          <div className="flex justify-between text-base font-semibold">
            <dt>Total</dt>
            <dd>{formatCurrency(order.total)}</dd>
          </div>
        </dl>
      </section>

      <section className="card p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">Payment</h2>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
          <p className="text-stone-700">
            {payment ? `${payment.method} - ${formatCurrency(payment.amount)}` : "No payment record"}
          </p>
          <Badge
            className={
              payment?.status === "PAID"
                ? "bg-emerald-100 text-emerald-800"
                : payment?.status === "REFUNDED"
                  ? "bg-stone-200 text-stone-700"
                  : "bg-amber-100 text-amber-800"
            }
          >
            {payment?.status === "PAID" ? "Paid" : payment?.status === "REFUNDED" ? "Refunded" : "Due at the counter"}
          </Badge>
        </div>
        {order.notes ? <p className="mt-3 text-sm text-stone-500">Kitchen notes: {order.notes}</p> : null}
      </section>

      <div className="flex flex-wrap gap-3">
        <Link href="/orders" className="btn-secondary">
          All my orders
        </Link>
        <Link href="/menu" className="btn-secondary">
          Order something else
        </Link>
        {order.status === "PLACED" && order.userId === user.id ? (
          <form action={cancelMyOrder}>
            <input type="hidden" name="orderId" value={order.id} />
            <button type="submit" className="btn-danger">
              Cancel order
            </button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
