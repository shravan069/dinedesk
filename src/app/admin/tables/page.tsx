import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { TABLE_STATUS_META } from "@/lib/orders";
import { Badge, SectionHeader } from "@/components/ui";
import { createTable, deleteTable, updateTableStatus } from "../actions";

type SearchParams = { error?: string };

export default async function AdminTablesPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole(["ADMIN"], "/admin/tables");
  const params = await searchParams;

  const tables = await prisma.diningTable.findMany({
    orderBy: { label: "asc" },
    include: { _count: { select: { orders: true, reservations: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-stone-900">Tables</h1>
        <p className="mt-1 text-sm text-stone-500">
          The floor plan guests pick from at checkout and when reserving.
        </p>
      </div>

      {params.error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {params.error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card p-5 lg:col-span-2">
          <SectionHeader title="Floor plan" description={`${tables.length} tables`} />
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-100">
                  <th className="th">Table</th>
                  <th className="th">Zone</th>
                  <th className="th">Seats</th>
                  <th className="th">Status</th>
                  <th className="th">History</th>
                  <th className="th">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {tables.map((table) => (
                  <tr key={table.id}>
                    <td className="td font-medium text-stone-900">{table.label}</td>
                    <td className="td">{table.zone}</td>
                    <td className="td">{table.seats}</td>
                    <td className="td">
                      <Badge className={TABLE_STATUS_META[table.status].badge}>
                        {TABLE_STATUS_META[table.status].label}
                      </Badge>
                    </td>
                    <td className="td text-xs text-stone-500">
                      {table._count.orders} orders / {table._count.reservations} bookings
                    </td>
                    <td className="td">
                      <div className="flex flex-wrap items-center gap-2">
                        <form action={updateTableStatus} className="flex items-center gap-1">
                          <input type="hidden" name="tableId" value={table.id} />
                          <select name="status" defaultValue={table.status} className="input py-1 text-xs">
                            <option value="AVAILABLE">Available</option>
                            <option value="OCCUPIED">Occupied</option>
                            <option value="RESERVED">Reserved</option>
                          </select>
                          <button type="submit" className="btn-secondary btn-sm">
                            Set
                          </button>
                        </form>
                        <form action={deleteTable}>
                          <input type="hidden" name="tableId" value={table.id} />
                          <button type="submit" className="text-xs font-medium text-stone-500 hover:text-rose-600">
                            Delete
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card h-fit p-5">
          <SectionHeader title="Add a table" />
          <form action={createTable} className="space-y-3">
            <div>
              <label className="label" htmlFor="label">
                Label
              </label>
              <input id="label" name="label" className="input" placeholder="T13" required />
            </div>
            <div>
              <label className="label" htmlFor="seats">
                Seats
              </label>
              <input id="seats" name="seats" type="number" min={1} max={30} defaultValue={4} className="input" required />
            </div>
            <div>
              <label className="label" htmlFor="zone">
                Zone
              </label>
              <input id="zone" name="zone" className="input" placeholder="Terrace" required />
            </div>
            <button type="submit" className="btn-primary w-full">
              Add table
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
