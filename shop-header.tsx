import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getCartCount } from "@/lib/cart";
import { logout } from "@/app/actions";

export async function ShopHeader() {
  const [user, cartCount] = await Promise.all([getCurrentUser(), getCartCount()]);

  return (
    <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
              DD
            </span>
            <span className="text-base font-semibold tracking-tight text-stone-900">DineDesk</span>
          </Link>
          <nav className="hidden items-center gap-1 sm:flex">
            <Link href="/menu" className="rounded-lg px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100">
              Menu
            </Link>
            <Link href="/reservations" className="rounded-lg px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100">
              Reservations
            </Link>
            <Link href="/orders" className="rounded-lg px-3 py-2 text-sm font-medium text-stone-600 hover:bg-stone-100">
              My orders
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/cart" className="btn-secondary btn-sm relative">
            Cart
            {cartCount > 0 ? (
              <span className="ml-1 rounded-full bg-brand-600 px-2 py-0.5 text-[11px] font-semibold text-white">
                {cartCount}
              </span>
            ) : null}
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <span className="hidden text-sm text-stone-600 sm:inline">{user.name}</span>
              {user.role !== "CUSTOMER" ? (
                <Link href={user.role === "ADMIN" ? "/admin" : "/kitchen"} className="btn-primary btn-sm">
                  {user.role === "ADMIN" ? "Admin" : "Kitchen"}
                </Link>
              ) : null}
              <form action={logout}>
                <button type="submit" className="btn-secondary btn-sm">
                  Sign out
                </button>
              </form>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link href="/login" className="btn-secondary btn-sm">
                Sign in
              </Link>
              <Link href="/register" className="btn-primary btn-sm">
                Sign up
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
