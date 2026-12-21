import { ShopHeader } from "@/components/shop-header";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <ShopHeader />
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      <footer className="mt-12 border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-8 text-sm text-stone-500 sm:flex-row sm:items-center sm:justify-between">
          <p>DineDesk - ordering and table management for modern restaurants.</p>
          <div className="flex gap-4">
            <span>Open daily, 11:00 - 23:00</span>
            <span>+91 44 4000 1234</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
