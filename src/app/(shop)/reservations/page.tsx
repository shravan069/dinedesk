import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDate, formatTime } from "@/lib/format";
import { RESERVATION_STATUS_META } from "@/lib/orders";
import { Badge, EmptyState } from "@/components/ui";
import { cancelMyReservation, createReservation } from "@/app/actions";

type SearchParams = { error?: string; booked?: string };

function toDateInput(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export default async function ReservationsPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const user = await requireUser("/reservations");

  const [tables, myReservations] = await Promise.all([
    prisma.diningTable.findMany({ orderBy: { label: "asc" } }),
    prisma.reservation.findMany({
      where: { userId: user.id },
      include: { table: true },
      orderBy: { reservedFor: "desc" },
      take: 20,
    }),
  ]);

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold text-stone-900">Reserve a table</h1>
        <p className="mt-1 text-sm text-stone-500">
          Book a table for tonight or later in the week. The host confirms each request.
        </p>
      </div>

      {params.booked ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Reservation requested. You will see it confirmed here once the host approves it.
        </div>
      ) : null}

      {params.error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {params.error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-5">
        <form action={createReservation} className="card space-y-4 p-5 lg:col-span-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="customerName">
                Name
              </label>
              <input id="customerName" name="customerName" defaultValue={user.name} className="input" required />
            </div>
            <div>
              <label className="label" htmlFor="customerPhone">
                Phone
              </label>
              <input
                id="customerPhone"
                name="customerPhone"
                defaultValue={user.phone ?? ""}
                placeholder="98400 12345"
                className="input"
                required
              />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="customerEmail">
              Email (optional)
            </label>
            <input id="customerEmail" name="customerEmail" type="email" defaultValue={user.email} className="input" />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="partySize">
                Guests
              </label>
              <input
                id="partySize"
                name="partySize"
                type="number"
                min={1}
                max={20}
                defaultValue={2}
                className="input"
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="date">
                Date
              </label>
              <input id="date" name="date" type="date" defaultValue={toDateInput(tomorrow)} className="input" required />
            </div>
            <div>
              <label className="label" htmlFor="time">
                Time
              </label>
              <input id="time" name="time" type="time" defaultValue="19:30" className="input" required />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="tableId">
              Preferred table (optional)
            </label>
            <select id="tableId" name="tableId" className="input" defaultValue="">
              <option value="">Let the host choose</option>
              {tables.map((table) => (
                <option key={table.id} value={table.id}>
                  {table.label} - {table.zone} ({table.seats} seats)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="label" htmlFor="notes">
              Anything we should know?
            </label>
            <textarea id="notes" name="notes" rows={2} className="input" placeholder="Birthday, high chair, window seat..." />
          </div>

          <button type="submit" className="btn-primary w-full">
            Request reservation
          </button>
        </form>

        <section className="lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-stone-500">Your bookings</h2>
          {myReservations.length === 0 ? (
            <EmptyState
              title="No reservations yet"
              description="Your table requests will appear here with their confirmation status."
            />
          ) : (
            <div className="space-y-3">
              {myReservations.map((reservation) => {
                const meta = RESERVATION_STATUS_META[reservation.status];
                return (
                  <div key={reservation.id} className="card p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-stone-900">
                          {formatDate(reservation.reservedFor)} at {formatTime(reservation.reservedFor)}
                        </p>
                        <p className="text-xs text-stone-500">
                          {reservation.partySize} guests
                          {reservation.table ? ` - Table ${reservation.table.label}` : ""}
                        </p>
                      </div>
                      <Badge className={meta.badge}>{meta.label}</Badge>
                    </div>
                    {["PENDING", "CONFIRMED"].includes(reservation.status) ? (
                      <form action={cancelMyReservation} className="mt-3">
                        <input type="hidden" name="reservationId" value={reservation.id} />
                        <button type="submit" className="text-xs font-medium text-stone-500 hover:text-rose-600">
                          Cancel reservation
                        </button>
                      </form>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
          <p className="mt-4 text-xs text-stone-500">
            Looking for the kitchen view?{" "}
            <Link href="/login" className="text-brand-700 hover:underline">
              Staff sign in
            </Link>
          </p>
        </section>
      </div>
    </div>
  );
}
