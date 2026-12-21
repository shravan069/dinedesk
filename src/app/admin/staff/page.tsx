import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { Badge, SectionHeader } from "@/components/ui";
import { createStaff, toggleStaff } from "../actions";

type SearchParams = { error?: string };

export default async function AdminStaffPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole(["ADMIN"], "/admin/staff");
  const params = await searchParams;

  const staff = await prisma.user.findMany({
    where: { role: { in: ["ADMIN", "KITCHEN"] } },
    orderBy: [{ role: "asc" }, { name: "asc" }],
    include: { _count: { select: { payments: true } } },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-stone-900">Staff</h1>
        <p className="mt-1 text-sm text-stone-500">
          Kitchen and manager accounts. Guest accounts are created by guests at sign up.
        </p>
      </div>

      {params.error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {params.error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="card lg:col-span-2">
          <div className="border-b border-stone-100 px-5 py-4">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-stone-500">Team</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-stone-100">
                  <th className="th">Name</th>
                  <th className="th">Role</th>
                  <th className="th">Contact</th>
                  <th className="th">Joined</th>
                  <th className="th">Status</th>
                  <th className="th">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {staff.map((member) => (
                  <tr key={member.id}>
                    <td className="td font-medium text-stone-900">{member.name}</td>
                    <td className="td">
                      <Badge
                        className={
                          member.role === "ADMIN" ? "bg-stone-900 text-white" : "bg-brand-100 text-brand-800"
                        }
                      >
                        {member.role === "ADMIN" ? "Manager" : "Kitchen"}
                      </Badge>
                    </td>
                    <td className="td text-xs text-stone-600">
                      {member.email}
                      {member.phone ? <p className="text-stone-400">{member.phone}</p> : null}
                    </td>
                    <td className="td text-xs text-stone-500">{formatDate(member.createdAt)}</td>
                    <td className="td">
                      <Badge
                        className={member.isActive ? "bg-emerald-100 text-emerald-800" : "bg-stone-200 text-stone-600"}
                      >
                        {member.isActive ? "Active" : "Disabled"}
                      </Badge>
                    </td>
                    <td className="td">
                      <form action={toggleStaff}>
                        <input type="hidden" name="userId" value={member.id} />
                        <button type="submit" className="btn-secondary btn-sm">
                          {member.isActive ? "Disable" : "Enable"}
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card h-fit p-5">
          <SectionHeader title="Add staff" />
          <form action={createStaff} className="space-y-3">
            <div>
              <label className="label" htmlFor="name">
                Name
              </label>
              <input id="name" name="name" className="input" required />
            </div>
            <div>
              <label className="label" htmlFor="email">
                Email
              </label>
              <input id="email" name="email" type="email" className="input" required />
            </div>
            <div>
              <label className="label" htmlFor="phone">
                Phone
              </label>
              <input id="phone" name="phone" className="input" />
            </div>
            <div>
              <label className="label" htmlFor="role">
                Role
              </label>
              <select id="role" name="role" className="input" defaultValue="KITCHEN">
                <option value="KITCHEN">Kitchen</option>
                <option value="ADMIN">Manager</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="password">
                Temporary password
              </label>
              <input id="password" name="password" type="text" minLength={8} className="input" required />
            </div>
            <button type="submit" className="btn-primary w-full">
              Create account
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
