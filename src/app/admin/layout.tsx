import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffNav } from "@/components/staff-nav";
import { logout } from "@/app/actions";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["ADMIN"], "/admin");

  const items = [
    { href: "/admin", label: "Overview" },
    { href: "/admin/orders", label: "Orders & payments" },
    { href: "/admin/menu", label: "Menu" },
    { href: "/admin/tables", label: "Tables" },
    { href: "/admin/reservations", label: "Reservations" },
    { href: "/admin/staff", label: "Staff" },
    { href: "/kitchen", label: "Kitchen board" },
  ];

  return (
    <div className="min-h-screen bg-stone-100">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link href="/admin" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
              DD
            </span>
            <span className="text-base font-semibold text-stone-900">DineDesk Admin</span>
          </Link>
          <div className="flex items-center gap-3 text-sm">
            <Link href="/menu" className="text-stone-500 hover:text-stone-800">
              Guest menu
            </Link>
            <span className="text-stone-500">{user.name}</span>
            <form action={logout}>
              <button type="submit" className="btn-secondary btn-sm">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6">
        <aside className="hidden w-56 shrink-0 lg:block">
          <StaffNav items={items} />
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
