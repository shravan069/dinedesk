"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import {
  createSession,
  destroySession,
  getCurrentUser,
  hashPassword,
  verifyPassword,
  dashboardFor,
} from "@/lib/auth";
import { readCart, writeCart, getCartDetails } from "@/lib/cart";
import { round2, TAX_RATE } from "@/lib/orders";

function safeNext(value: FormDataEntryValue | null, fallback: string) {
  const next = typeof value === "string" ? value : "";
  if (next.startsWith("/") && !next.startsWith("//")) return next;
  return fallback;
}

export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"), "");

  if (!email || !password) {
    redirect(`/login?error=${encodeURIComponent("Enter your email and password")}`);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.isActive || !(await verifyPassword(password, user.passwordHash))) {
    redirect(`/login?error=${encodeURIComponent("Those credentials do not match our records")}`);
  }

  await createSession(user);
  redirect(next || dashboardFor(user.role));
}

export async function register(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const phone = String(formData.get("phone") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (name.length < 2 || !email.includes("@") || password.length < 8) {
    redirect(
      `/register?error=${encodeURIComponent("Enter a name, a valid email and a password of at least 8 characters")}`,
    );
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    redirect(`/register?error=${encodeURIComponent("An account with that email already exists")}`);
  }

  const user = await prisma.user.create({
    data: {
      name,
      email,
      phone: phone || null,
      role: "CUSTOMER",
      passwordHash: await hashPassword(password),
    },
  });

  await createSession(user);
  redirect("/menu");
}

export async function logout() {
  await destroySession();
  redirect("/");
}

export async function addToCart(formData: FormData) {
  const itemId = String(formData.get("itemId") ?? "");
  const quantity = Math.max(1, Math.min(20, Number(formData.get("quantity") ?? 1) || 1));
  const returnTo = safeNext(formData.get("returnTo"), "/menu");

  if (!itemId) redirect(returnTo);

  const item = await prisma.menuItem.findUnique({ where: { id: itemId } });
  if (!item || !item.isAvailable) {
    redirect(`${returnTo}?error=${encodeURIComponent("That item is not available right now")}`);
  }

  const lines = await readCart();
  const existing = lines.find((line) => line.itemId === itemId);
  if (existing) {
    existing.quantity = Math.min(20, existing.quantity + quantity);
  } else {
    lines.push({ itemId, quantity });
  }

  await writeCart(lines);
  revalidatePath("/cart");
  revalidatePath("/menu");
  redirect(returnTo);
}

export async function updateCartQuantity(formData: FormData) {
  const itemId = String(formData.get("itemId") ?? "");
  const delta = Number(formData.get("delta") ?? 0);

  const lines = await readCart();
  const line = lines.find((candidate) => candidate.itemId === itemId);
  if (line) {
    line.quantity = Math.max(0, Math.min(20, line.quantity + delta));
  }

  await writeCart(lines);
  revalidatePath("/cart");
  redirect("/cart");
}

export async function removeFromCart(formData: FormData) {
  const itemId = String(formData.get("itemId") ?? "");
  const lines = (await readCart()).filter((line) => line.itemId !== itemId);
  await writeCart(lines);
  revalidatePath("/cart");
  redirect("/cart");
}

export async function clearCart() {
  await writeCart([]);
  revalidatePath("/cart");
  redirect("/cart");
}

export async function placeOrder(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent("/cart")}`);
  }

  const cart = await getCartDetails();
  if (cart.lines.length === 0) {
    redirect(`/cart?error=${encodeURIComponent("Your cart is empty")}`);
  }

  const orderType = String(formData.get("orderType") ?? "DINE_IN");
  if (!["DINE_IN", "TAKEAWAY", "DELIVERY"].includes(orderType)) {
    redirect(`/cart?error=${encodeURIComponent("Choose how you want your order")}`);
  }

  const tableId = String(formData.get("tableId") ?? "");
  if (orderType === "DINE_IN" && !tableId) {
    redirect(`/cart?error=${encodeURIComponent("Pick a table for dine-in orders")}`);
  }

  const paymentMethod = String(formData.get("paymentMethod") ?? "CASH");
  if (!["CASH", "CARD", "UPI"].includes(paymentMethod)) {
    redirect(`/cart?error=${encodeURIComponent("Choose a payment method")}`);
  }

  const unavailable = cart.lines.filter((line) => !line.isAvailable);
  if (unavailable.length > 0) {
    redirect(
      `/cart?error=${encodeURIComponent(`Sold out: ${unavailable.map((line) => line.name).join(", ")}`)}`,
    );
  }

  const notes = String(formData.get("notes") ?? "").trim().slice(0, 300);
  const customerName = String(formData.get("customerName") ?? user.name).trim() || user.name;
  const customerPhone = String(formData.get("customerPhone") ?? user.phone ?? "").trim() || null;

  const prepRows = await prisma.menuItem.findMany({
    where: { id: { in: cart.lines.map((line) => line.itemId) } },
    select: { prepMinutes: true },
  });
  const prepMinutes = Math.max(10, ...prepRows.map((item) => item.prepMinutes));

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const todayCount = await prisma.order.count({ where: { placedAt: { gte: startOfDay } } });
  const stamp = `${startOfDay.getFullYear()}${String(startOfDay.getMonth() + 1).padStart(2, "0")}${String(
    startOfDay.getDate(),
  ).padStart(2, "0")}`;

  let orderId = "";
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const orderNumber = `DD-${stamp}-${String(todayCount + 1 + attempt).padStart(3, "0")}`;
    try {
      const order = await prisma.order.create({
        data: {
          orderNumber,
          userId: user.id,
          customerName,
          customerPhone,
          orderType: orderType as "DINE_IN" | "TAKEAWAY" | "DELIVERY",
          tableId: orderType === "DINE_IN" ? tableId : null,
          notes: notes || null,
          subtotal: round2(cart.subtotal),
          taxAmount: round2(cart.tax),
          total: round2(cart.total),
          estimatedMinutes: prepMinutes,
          items: {
            create: cart.lines.map((line) => ({
              menuItemId: line.itemId,
              name: line.name,
              unitPrice: line.unitPrice,
              quantity: line.quantity,
              lineTotal: round2(line.lineTotal),
            })),
          },
          payments: {
            create: {
              method: paymentMethod as "CASH" | "CARD" | "UPI",
              status: "PENDING",
              amount: round2(cart.total),
            },
          },
        },
      });
      orderId = order.id;
      break;
    } catch (error) {
      const code = (error as { code?: string }).code;
      if (code !== "P2002" || attempt === 2) throw error;
    }
  }

  if (orderType === "DINE_IN" && tableId) {
    await prisma.diningTable.update({ where: { id: tableId }, data: { status: "OCCUPIED" } });
  }

  await writeCart([]);
  revalidatePath("/kitchen");
  revalidatePath("/admin");
  revalidatePath("/orders");
  redirect(`/orders/${orderId}?placed=1`);
}

export async function cancelMyOrder(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const orderId = String(formData.get("orderId") ?? "");
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || order.userId !== user.id || order.status !== "PLACED") {
    redirect(`/orders/${orderId}?error=${encodeURIComponent("This order can no longer be cancelled")}`);
  }

  await prisma.order.update({
    where: { id: orderId },
    data: { status: "CANCELLED", cancelledAt: new Date() },
  });

  if (order.tableId) {
    await prisma.diningTable.update({ where: { id: order.tableId }, data: { status: "AVAILABLE" } });
  }

  await prisma.payment.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "REFUNDED" } });

  revalidatePath("/orders");
  revalidatePath("/kitchen");
  redirect(`/orders/${orderId}`);
}

export async function createReservation(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent("/reservations")}`);
  }

  const customerName = String(formData.get("customerName") ?? user.name).trim();
  const customerPhone = String(formData.get("customerPhone") ?? "").trim();
  const customerEmail = String(formData.get("customerEmail") ?? user.email).trim();
  const partySize = Number(formData.get("partySize") ?? 0);
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const tableId = String(formData.get("tableId") ?? "");
  const notes = String(formData.get("notes") ?? "").trim().slice(0, 300);

  if (!customerName || !customerPhone || !date || !time || partySize < 1 || partySize > 20) {
    redirect(
      `/reservations?error=${encodeURIComponent("Add your name, phone, party size, date and time")}`,
    );
  }

  const reservedFor = new Date(`${date}T${time}:00`);
  if (Number.isNaN(reservedFor.getTime())) {
    redirect(`/reservations?error=${encodeURIComponent("That date and time could not be read")}`);
  }

  if (reservedFor.getTime() < Date.now() - 5 * 60 * 1000) {
    redirect(`/reservations?error=${encodeURIComponent("Pick a time in the future")}`);
  }

  if (tableId) {
    const clash = await prisma.reservation.findFirst({
      where: {
        tableId,
        status: { in: ["PENDING", "CONFIRMED", "SEATED"] },
        reservedFor: {
          gte: new Date(reservedFor.getTime() - 90 * 60 * 1000),
          lte: new Date(reservedFor.getTime() + 90 * 60 * 1000),
        },
      },
    });

    if (clash) {
      redirect(`/reservations?error=${encodeURIComponent("That table is already booked around that time")}`);
    }
  }

  await prisma.reservation.create({
    data: {
      customerName,
      customerPhone,
      customerEmail: customerEmail || null,
      partySize,
      reservedFor,
      tableId: tableId || null,
      notes: notes || null,
      userId: user.id,
      status: "PENDING",
    },
  });

  revalidatePath("/reservations");
  revalidatePath("/admin/reservations");
  redirect(`/reservations?booked=1`);
}

export async function cancelMyReservation(formData: FormData) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const reservationId = String(formData.get("reservationId") ?? "");
  const reservation = await prisma.reservation.findUnique({ where: { id: reservationId } });

  if (!reservation || reservation.userId !== user.id) {
    redirect(`/reservations?error=${encodeURIComponent("That reservation was not found")}`);
  }

  if (!["PENDING", "CONFIRMED"].includes(reservation.status)) {
    redirect(`/reservations?error=${encodeURIComponent("This reservation can no longer be cancelled")}`);
  }

  await prisma.reservation.update({ where: { id: reservationId }, data: { status: "CANCELLED" } });

  if (reservation.tableId) {
    const table = await prisma.diningTable.findUnique({ where: { id: reservation.tableId } });
    if (table?.status === "RESERVED") {
      await prisma.diningTable.update({ where: { id: table.id }, data: { status: "AVAILABLE" } });
    }
  }

  revalidatePath("/reservations");
  revalidatePath("/admin/reservations");
  redirect("/reservations");
}
