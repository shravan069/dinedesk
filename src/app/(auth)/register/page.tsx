import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser, dashboardFor } from "@/lib/auth";
import { register } from "@/app/actions";

type SearchParams = { error?: string };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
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
          <h1 className="text-xl font-semibold text-stone-900">Create a guest account</h1>
          <p className="mt-1 text-sm text-stone-500">Order, track and reserve with one login.</p>

          {params.error ? (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {params.error}
            </div>
          ) : null}

          <form action={register} className="mt-5 space-y-4">
            <div>
              <label className="label" htmlFor="name">
                Full name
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
              <input id="phone" name="phone" className="input" placeholder="98400 12345" />
            </div>
            <div>
              <label className="label" htmlFor="password">
                Password
              </label>
              <input id="password" name="password" type="password" minLength={8} className="input" required />
              <p className="mt-1 text-xs text-stone-500">At least 8 characters.</p>
            </div>
            <button type="submit" className="btn-primary w-full">
              Create account
            </button>
          </form>

          <p className="mt-4 text-sm text-stone-500">
            Already registered?{" "}
            <Link href="/login" className="font-medium text-brand-700 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
