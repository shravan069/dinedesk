import { cookies } from "next/headers";
import { prisma } from "./db";

export const CART_COOKIE = "dinedesk_cart";

export type CartLine = { itemId: string; quantity: number };

export async function readCart(): Promise<CartLine[]> {
  const store = await cookies();
  const raw = store.get(CART_COOKIE)?.value;
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as CartLine[];
    return parsed.filter((line) => typeof line.itemId === "string" && Number.isFinite(line.quantity) && line.quantity > 0);
  } catch {
    return [];
  }
}

export async function writeCart(lines: CartLine[]) {
  const store = await cookies();
  const compact = lines.filter((line) => line.quantity > 0).slice(0, 40);
  if (compact.length === 0) {
    store.delete(CART_COOKIE);
    return;
  }
  store.set(CART_COOKIE, JSON.stringify(compact), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24,
  });
}

export async function getCartCount() {
  const lines = await readCart();
  return lines.reduce((sum, line) => sum + line.quantity, 0);
}

export async function getCartDetails() {
  const lines = await readCart();
  if (lines.length === 0) {
    return { lines: [], subtotal: 0, tax: 0, total: 0, count: 0 };
  }

  const items = await prisma.menuItem.findMany({
    where: { id: { in: lines.map((line) => line.itemId) } },
    include: { category: true },
  });

  const detailed = lines
    .map((line) => {
      const item = items.find((candidate) => candidate.id === line.itemId);
      if (!item) return null;
      const unitPrice = Number(item.price);
      return {
        itemId: item.id,
        name: item.name,
        category: item.category.name,
        unitPrice,
        quantity: line.quantity,
        lineTotal: unitPrice * line.quantity,
        isAvailable: item.isAvailable,
      };
    })
    .filter((line): line is NonNullable<typeof line> => line !== null);

  const subtotal = detailed.reduce((sum, line) => sum + line.lineTotal, 0);
  const tax = Math.round(subtotal * 0.05 * 100) / 100;

  return {
    lines: detailed,
    subtotal,
    tax,
    total: Math.round((subtotal + tax) * 100) / 100,
    count: detailed.reduce((sum, line) => sum + line.quantity, 0),
  };
}
