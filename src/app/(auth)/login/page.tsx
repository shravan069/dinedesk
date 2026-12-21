import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, dashboardFor } from "@/lib/auth";
import { login } from "@/app/actions";

type SearchParams = { error?: string; next?: string };

export default async function LoginPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const user = await getCurrentUser();
  if (user) redirect(dashboardFor(user.role));

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-100 px-4 py-12">
      <div className="w-full max-w-md">
        <Link href="/" className="mb-6 flex items-center justify-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-600 text-sm font-bold text-white">
            DD
          </span>
          <span className="text-lg font-semibold text-stone-900">DineDesk</span>
        </Link>

        <div className="card p-7">
          <h1 className="text-xl font-semibold text-stone-900">Sign in</h1>
          <p className="mt-1 text-sm text-stone-500">Guests, kitchen staff and managers use the same form.</p>

          {params.error ? (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {params.error}
            </div>
          ) : null}

          <form action={login} className="mt-5 space-y-4">
            <input type="hidden" name="next" value={params.next ?? ""} />
            <div>
              <label className="label" htmlFor="email">
                Email
              </label>
              <input id="email" name="email" type="email" autoComplete="email" className="input" required />
            </div>
            <div>
              <label className="label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                className="input"
                required
              />
            </div>
            <button type="submit" className="btn-primary w-full">
              Sign in
            </button>
          </form>

          <p className="mt-4 text-sm text-stone-500">
            New here?{" "}
            <Link href="/register" className="font-medium text-brand-700 hover:underline">
              Create a guest account
            </Link>
          </p>
        </div>

        <div className="mt-4 rounded-xl border border-stone-200 bg-white p-5 text-sm">
          <p className="font-medium text-stone-800">Demo accounts</p>
          <p className="mt-1 text-xs text-stone-500">Password for all: Demo@1234</p>
          <ul className="mt-3 space-y-1 text-xs text-stone-600">
            <li>admin@dinedesk.dev - manager console</li>
            <li>kitchen@dinedesk.dev - kitchen board</li>
            <li>customer@dinedesk.dev - guest ordering</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
