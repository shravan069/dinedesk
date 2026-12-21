import type { OrderStatus, OrderType, ReservationStatus, TableStatus } from "@prisma/client";

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; badge: string; next?: OrderStatus; action?: string }
> = {
  PLACED: { label: "Placed", badge: "bg-sky-100 text-sky-800", next: "PREPARING", action: "Start preparing" },
  PREPARING: { label: "Preparing", badge: "bg-amber-100 text-amber-800", next: "READY", action: "Mark ready" },
  READY: { label: "Ready", badge: "bg-emerald-100 text-emerald-800", next: "SERVED", action: "Mark served" },
  SERVED: { label: "Served", badge: "bg-stone-200 text-stone-700", next: "COMPLETED", action: "Close order" },
  COMPLETED: { label: "Completed", badge: "bg-stone-200 text-stone-700" },
  CANCELLED: { label: "Cancelled", badge: "bg-rose-100 text-rose-700" },
};

export const ORDER_TYPE_LABEL: Record<OrderType, string> = {
  DINE_IN: "Dine in",
  TAKEAWAY: "Takeaway",
  DELIVERY: "Delivery",
};

export const RESERVATION_STATUS_META: Record<ReservationStatus, { label: string; badge: string }> = {
  PENDING: { label: "Pending", badge: "bg-amber-100 text-amber-800" },
  CONFIRMED: { label: "Confirmed", badge: "bg-emerald-100 text-emerald-800" },
  SEATED: { label: "Seated", badge: "bg-sky-100 text-sky-800" },
  COMPLETED: { label: "Completed", badge: "bg-stone-200 text-stone-700" },
  CANCELLED: { label: "Cancelled", badge: "bg-rose-100 text-rose-700" },
};

export const TABLE_STATUS_META: Record<TableStatus, { label: string; badge: string }> = {
  AVAILABLE: { label: "Available", badge: "bg-emerald-100 text-emerald-800" },
  OCCUPIED: { label: "Occupied", badge: "bg-rose-100 text-rose-700" },
  RESERVED: { label: "Reserved", badge: "bg-amber-100 text-amber-800" },
};

export const ORDER_FLOW: OrderStatus[] = ["PLACED", "PREPARING", "READY", "SERVED", "COMPLETED"];

export const TAX_RATE = 0.05;

export function round2(value: number) {
  return Math.round(value * 100) / 100;
}
