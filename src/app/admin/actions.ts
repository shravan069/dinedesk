"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { hashPassword, requireRole } from "@/lib/auth";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

export async function createCategory(formData: FormData) {
  await requireRole(["ADMIN"], "/admin/menu");

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const sortOrder = Number(formData.get("sortOrder") ?? 0) || 0;

  if (!name) redirect(`/admin/menu?error=${encodeURIComponent("Give the category a name")}`);

  const slug = slugify(name);
  const existing = await prisma.category.findFirst({ where: { OR: [{ name }, { slug }] } });
  if (existing) {
    redirect(`/admin/menu?error=${encodeURIComponent("That category already exists")}`);
  }

  await prisma.category.create({
    data: { name, slug, description: description || null, sortOrder },
  });

  revalidatePath("/admin/menu");
  revalidatePath("/menu");
  redirect("/admin/menu");
}

export async function createMenuItem(formData: FormData) {
  await requireRole(["ADMIN"], "/admin/menu");

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const price = Number(formData.get("price") ?? 0);
  const categoryId = String(formData.get("categoryId") ?? "");
  const prepMinutes = Math.max(1, Math.min(120, Number(formData.get("prepMinutes") ?? 15) || 15));

  if (!name || !description || !categoryId || !Number.isFinite(price) || price <= 0) {
    redirect(
      `/admin/menu?error=${encodeURIComponent("A dish needs a name, description, category and a price above zero")}`,
    );
  }

  await prisma.menuItem.create({
    data: {
      name,
      description,
      price,
      categoryId,
      prepMinutes,
      isVegetarian: formData.get("isVegetarian") === "on",
      isSpicy: formData.get("isSpicy") === "on",
      isAvailable: true,
    },
  });

  revalidatePath("/admin/menu");
  revalidatePath("/menu");
  redirect("/admin/menu");
}

export async function toggleMenuItem(formData: FormData) {
  await requireRole(["ADMIN"], "/admin/menu");

  const itemId = String(formData.get("itemId") ?? "");
  const item = await prisma.menuItem.findUnique({ where: { id: itemId } });
  if (!item) redirect("/admin/menu");

  await prisma.menuItem.update({ where: { id: itemId }, data: { isAvailable: !item.isAvailable } });

  revalidatePath("/admin/menu");
  revalidatePath("/menu");
  redirect("/admin/menu");
}

export async function deleteMenuItem(formData: FormData) {
  await requireRole(["ADMIN"], "/admin/menu");

  const itemId = String(formData.get("itemId") ?? "");
  const usedInOrders = await prisma.orderItem.count({ where: { menuItemId: itemId } });

  if (usedInOrders > 0) {
    await prisma.menuItem.update({ where: { id: itemId }, data: { isAvailable: false } });
    redirect(
      `/admin/menu?error=${encodeURIComponent("That dish appears on past orders, so it was marked unavailable instead of deleted")}`,
    );
  }

  await prisma.menuItem.delete({ where: { id: itemId } }).catch(() => null);
  revalidatePath("/admin/menu");
  revalidatePath("/menu");
  redirect("/admin/menu");
}

export async function createTable(formData: FormData) {
  await requireRole(["ADMIN"], "/admin/tables");

  const label = String(formData.get("label") ?? "").trim();
  const seats = Number(formData.get("seats") ?? 0);
  const zone = String(formData.get("zone") ?? "").trim();

  if (!label || !zone || seats < 1 || seats > 30) {
    redirect(`/admin/tables?error=${encodeURIComponent("A table needs a label, a zone and 1 to 30 seats")}`);
  }

  const existing = await prisma.diningTable.findUnique({ where: { label } });
  if (existing) {
    redirect(`/admin/tables?error=${encodeURIComponent("That table label is already in use")}`);
  }

  await prisma.diningTable.create({ data: { label, seats, zone } });
  revalidatePath("/admin/tables");
  revalidatePath("/cart");
  redirect("/admin/tables");
}

export async function updateTableStatus(formData: FormData) {
  await requireRole(["ADMIN"], "/admin/tables");

  const tableId = String(formData.get("tableId") ?? "");
  const status = String(formData.get("status") ?? "AVAILABLE");

  if (!["AVAILABLE", "OCCUPIED", "RESERVED"].includes(status)) redirect("/admin/tables");

  await prisma.diningTable.update({
    where: { id: tableId },
    data: { status: status as "AVAILABLE" | "OCCUPIED" | "RESERVED" },
  });

  revalidatePath("/admin/tables");
  revalidatePath("/cart");
  redirect("/admin/tables");
}

export async function deleteTable(formData: FormData) {
  await requireRole(["ADMIN"], "/admin/tables");

  const tableId = String(formData.get("tableId") ?? "");
  const used = await prisma.order.count({ where: { tableId } });

  if (used > 0) {
    redirect(`/admin/tables?error=${encodeURIComponent("That table has orders against it and cannot be removed")}`);
  }

  await prisma.diningTable.delete({ where: { id: tableId } }).catch(() => null);
  revalidatePath("/admin/tables");
  redirect("/admin/tables");
}

export async function createStaff(formData: FormData) {
  await requireRole(["ADMIN"], "/admin/staff");

  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const role = String(formData.get("role") ?? "KITCHEN");

  if (!name || !email.includes("@") || password.length < 8) {
    redirect(
      `/admin/staff?error=${encodeURIComponent("A staff member needs a name, a valid email and a password of 8+ characters")}`,
    );
  }

  if (!["KITCHEN", "ADMIN"].includes(role)) {
    redirect(`/admin/staff?error=${encodeURIComponent("Pick a staff role")}`);
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    redirect(`/admin/staff?error=${encodeURIComponent("An account with that email already exists")}`);
  }

  await prisma.user.create({
    data: {
      name,
      email,
      phone: phone || null,
      role: role as "KITCHEN" | "ADMIN",
      passwordHash: await hashPassword(password),
    },
  });

  revalidatePath("/admin/staff");
  redirect("/admin/staff");
}

export async function toggleStaff(formData: FormData) {
  await requireRole(["ADMIN"], "/admin/staff");

  const userId = String(formData.get("userId") ?? "");
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) redirect("/admin/staff");

  if (user.role === "CUSTOMER") {
    redirect(`/admin/staff?error=${encodeURIComponent("Guest accounts are managed by the guests themselves")}`);
  }

  await prisma.user.update({ where: { id: userId }, data: { isActive: !user.isActive } });
  revalidatePath("/admin/staff");
  redirect("/admin/staff");
}

export async function recordPayment(formData: FormData) {
  await requireRole(["ADMIN"], "/admin/orders");

  const orderId = String(formData.get("orderId") ?? "");
  const method = String(formData.get("method") ?? "CASH");
  const reference = String(formData.get("reference") ?? "").trim();
  const returnTo = String(formData.get("returnTo") ?? "/admin/orders");

  if (!["CASH", "CARD", "UPI"].includes(method)) redirect(returnTo);

  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { payments: true } });
  if (!order) redirect(returnTo);

  const payment = order.payments[0];

  if (payment) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        method: method as "CASH" | "CARD" | "UPI",
        status: "PAID",
        paidAt: new Date(),
        reference: reference || null,
      },
    });
  } else {
    await prisma.payment.create({
      data: {
        orderId,
        method: method as "CASH" | "CARD" | "UPI",
        status: "PAID",
        amount: order.total,
        paidAt: new Date(),
        reference: reference || null,
      },
    });
  }

  revalidatePath("/admin/orders");
  revalidatePath("/admin");
  revalidatePath(`/orders/${orderId}`);
  redirect(returnTo);
}

export async function updateReservationStatus(formData: FormData) {
  await requireRole(["ADMIN"], "/admin/reservations");

  const reservationId = String(formData.get("reservationId") ?? "");
  const status = String(formData.get("status") ?? "");

  if (!["CONFIRMED", "SEATED", "COMPLETED", "CANCELLED"].includes(status)) {
    redirect("/admin/reservations");
  }

  const reservation = await prisma.reservation.findUnique({ where: { id: reservationId } });
  if (!reservation) redirect("/admin/reservations");

  await prisma.reservation.update({
    where: { id: reservationId },
    data: { status: status as "CONFIRMED" | "SEATED" | "COMPLETED" | "CANCELLED" },
  });

  if (reservation.tableId) {
    const tableStatus =
      status === "SEATED" ? "OCCUPIED" : status === "CONFIRMED" ? "RESERVED" : "AVAILABLE";
    await prisma.diningTable.update({ where: { id: reservation.tableId }, data: { status: tableStatus } });
  }

  revalidatePath("/admin/reservations");
  revalidatePath("/admin");
  revalidatePath("/reservations");
  redirect("/admin/reservations");
}
