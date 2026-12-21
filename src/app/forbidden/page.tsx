import Link from "next/link";

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-100 px-4">
      <div className="card max-w-md p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">403</p>
        <h1 className="mt-2 text-xl font-semibold text-stone-900">This area is for staff only</h1>
        <p className="mt-2 text-sm text-stone-500">
          Your account does not have access to that page. Guest accounts can order, track orders and
          reserve tables.
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link href="/menu" className="btn-primary btn-sm">
            Back to the menu
          </Link>
          <Link href="/login" className="btn-secondary btn-sm">
            Sign in as staff
          </Link>
        </div>
      </div>
    </div>
  );
}
