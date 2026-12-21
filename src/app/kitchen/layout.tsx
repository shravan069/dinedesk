import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { StaffNav } from "@/components/staff-nav";
import { logout } from "@/app/actions";

export default async function KitchenLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["KITCHEN", "ADMIN"], "/kitchen");

  const items =
    user.role === "ADMIN"
      ? [
          { href: "/kitchen", label: "Kitchen board" },
          { href: "/admin", label: "Admin console" },
          { href: "/menu", label: "Guest menu" },
        ]
      : [
          { href: "/kitchen", label: "Kitchen board" },
          { href: "/menu", label: "Guest menu" },
        ];

  return (
    <div className="min-h-screen bg-stone-100">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
          <Link href="/kitchen" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-stone-900 text-sm font-bold text-white">
              DD
            </span>
            <span className="text-base font-semibold text-stone-900">DineDesk Kitchen</span>
          </Link>
          <div className="flex items-center gap-3 text-sm">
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
        <aside className="hidden w-52 shrink-0 lg:block">
          <StaffNav items={items} />
        </aside>
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
