import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { formatDate, formatTime } from "@/lib/format";
import { RESERVATION_STATUS_META } from "@/lib/orders";
import { Badge } from "@/components/ui";
import { updateReservationStatus } from "../actions";

export default async function AdminReservationsPage() {
  await requireRole(["ADMIN"], "/admin/reservations");

  const reservations = await prisma.reservation.findMany({
    include: { table: true },
    orderBy: { reservedFor: "desc" },
    take: 40,
  });

  const pending = reservations.filter((reservation) => reservation.status === "PENDING");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-stone-900">Reservations</h1>
        <p className="mt-1 text-sm text-stone-500">
          {pending.length} awaiting confirmation. Confirming a booking holds its table.
        </p>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-stone-100">
                <th className="th">Guest</th>
                <th className="th">When</th>
                <th className="th">Party</th>
                <th className="th">Table</th>
                <th className="th">Status</th>
                <th className="th">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {reservations.length === 0 ? (
                <tr>
                  <td className="td text-stone-500" colSpan={6}>
                    No reservations yet.
                  </td>
                </tr>
              ) : null}
              {reservations.map((reservation) => (
                <tr key={reservation.id}>
                  <td className="td">
                    <p className="font-medium text-stone-900">{reservation.customerName}</p>
                    <p className="text-xs text-stone-500">{reservation.customerPhone}</p>
                    {reservation.notes ? (
                      <p className="mt-1 max-w-xs text-xs text-stone-400">{reservation.notes}</p>
                    ) : null}
                  </td>
                  <td className="td">
                    {formatDate(reservation.reservedFor)}
                    <p className="text-xs text-stone-500">{formatTime(reservation.reservedFor)}</p>
                  </td>
                  <td className="td">{reservation.partySize}</td>
                  <td className="td">{reservation.table ? reservation.table.label : "Unassigned"}</td>
                  <td className="td">
                    <Badge className={RESERVATION_STATUS_META[reservation.status].badge}>
                      {RESERVATION_STATUS_META[reservation.status].label}
                    </Badge>
                  </td>
                  <td className="td">
                    <div className="flex flex-wrap gap-1">
                      {reservation.status === "PENDING" ? (
                        <form action={updateReservationStatus}>
                          <input type="hidden" name="reservationId" value={reservation.id} />
                          <input type="hidden" name="status" value="CONFIRMED" />
                          <button type="submit" className="btn-primary btn-sm">
                            Confirm
                          </button>
                        </form>
                      ) : null}
                      {["PENDING", "CONFIRMED"].includes(reservation.status) ? (
                        <>
                          <form action={updateReservationStatus}>
                            <input type="hidden" name="reservationId" value={reservation.id} />
                            <input type="hidden" name="status" value="SEATED" />
                            <button type="submit" className="btn-secondary btn-sm">
                              Seat
                            </button>
                          </form>
                          <form action={updateReservationStatus}>
                            <input type="hidden" name="reservationId" value={reservation.id} />
                            <input type="hidden" name="status" value="CANCELLED" />
                            <button type="submit" className="text-xs font-medium text-stone-500 hover:text-rose-600">
                              Cancel
                            </button>
                          </form>
                        </>
                      ) : null}
                      {reservation.status === "SEATED" ? (
                        <form action={updateReservationStatus}>
                          <input type="hidden" name="reservationId" value={reservation.id} />
                          <input type="hidden" name="status" value="COMPLETED" />
                          <button type="submit" className="btn-secondary btn-sm">
                            Complete
                          </button>
                        </form>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
