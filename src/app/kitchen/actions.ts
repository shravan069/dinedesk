"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import type { OrderStatus } from "@prisma/client";

const ALLOWED: Record<OrderStatus, OrderStatus | undefined> = {
  PLACED: "PREPARING",
  PREPARING: "READY",
  READY: "SERVED",
  SERVED: "COMPLETED",
  COMPLETED: undefined,
  CANCELLED: undefined,
};

export async function advanceOrder(formData: FormData) {
  await requireRole(["KITCHEN", "ADMIN"], "/kitchen");

  const orderId = String(formData.get("orderId") ?? "");
  const returnTo = String(formData.get("returnTo") ?? "/kitchen");

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) redirect(returnTo);

  const next = ALLOWED[order.status];
  if (!next) redirect(returnTo);

  const now = new Date();
  const data: Record<string, unknown> = { status: next };

  if (next === "PREPARING") data.acceptedAt = now;
  if (next === "READY") data.readyAt = now;
  if (next === "SERVED") data.servedAt = now;
  if (next === "COMPLETED") data.completedAt = now;

  await prisma.order.update({ where: { id: orderId }, data });

  if ((next === "SERVED" || next === "COMPLETED") && order.tableId) {
    await prisma.diningTable.update({ where: { id: order.tableId }, data: { status: "AVAILABLE" } });
  }

  revalidatePath("/kitchen");
  revalidatePath("/admin");
  revalidatePath("/admin/orders");
  revalidatePath(`/orders/${orderId}`);
  redirect(returnTo);
}

export async function cancelOrder(formData: FormData) {
  await requireRole(["KITCHEN", "ADMIN"], "/kitchen");

  const orderId = String(formData.get("orderId") ?? "");
  const returnTo = String(formData.get("returnTo") ?? "/kitchen");

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || !["PLACED", "PREPARING"].includes(order.status)) {
    redirect(returnTo);
  }

  await prisma.order.update({
    where: { id: orderId },
    data: { status: "CANCELLED", cancelledAt: new Date() },
  });

  if (order.tableId) {
    await prisma.diningTable.update({ where: { id: order.tableId }, data: { status: "AVAILABLE" } });
  }

  await prisma.payment.updateMany({
    where: { orderId, status: "PENDING" },
    data: { status: "REFUNDED" },
  });

  revalidatePath("/kitchen");
  revalidatePath("/admin");
  redirect(returnTo);
}
