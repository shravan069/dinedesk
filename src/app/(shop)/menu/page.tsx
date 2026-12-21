import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatCurrency } from "@/lib/format";
import { EmptyState, VegDot } from "@/components/ui";
import { addToCart } from "@/app/actions";

type SearchParams = { category?: string; q?: string; error?: string };

export default async function MenuPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const activeCategory = params.category ?? "all";
  const query = (params.q ?? "").trim();

  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { items: true } } },
  });

  const items = await prisma.menuItem.findMany({
    where: {
      ...(activeCategory !== "all" ? { category: { slug: activeCategory } } : {}),
      ...(query
        ? {
            OR: [
              { name: { contains: query, mode: "insensitive" as const } },
              { description: { contains: query, mode: "insensitive" as const } },
            ],
          }
        : {}),
    },
    include: { category: true },
    orderBy: [{ category: { sortOrder: "asc" } }, { name: "asc" }],
  });

  const buildHref = (slug: string) => {
    const next = new URLSearchParams();
    if (slug !== "all") next.set("category", slug);
    if (query) next.set("q", query);
    const suffix = next.toString();
    return suffix ? `/menu?${suffix}` : "/menu";
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-stone-900">Menu</h1>
          <p className="mt-1 text-sm text-stone-500">
            {items.length} {items.length === 1 ? "dish" : "dishes"} available
            {query ? ` for "${query}"` : ""}
          </p>
        </div>
        <form action="/menu" method="get" className="flex w-full max-w-sm gap-2">
          {activeCategory !== "all" ? <input type="hidden" name="category" value={activeCategory} /> : null}
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search dishes"
            className="input"
          />
          <button type="submit" className="btn-secondary btn-sm">
            Search
          </button>
        </form>
      </div>

      {params.error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {params.error}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Link
          href={buildHref("all")}
          className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
            activeCategory === "all"
              ? "bg-stone-900 text-white"
              : "border border-stone-300 bg-white text-stone-600 hover:bg-stone-100"
          }`}
        >
          All
        </Link>
        {categories.map((category) => (
          <Link
            key={category.id}
            href={buildHref(category.slug)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium transition ${
              activeCategory === category.slug
                ? "bg-stone-900 text-white"
                : "border border-stone-300 bg-white text-stone-600 hover:bg-stone-100"
            }`}
          >
            {category.name}
            <span className="ml-1.5 text-xs opacity-60">{category._count.items}</span>
          </Link>
        ))}
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="Nothing matches that search"
          description="Try a different dish name, or clear the filters to see the full menu."
          action={
            <Link href="/menu" className="btn-secondary btn-sm">
              Clear filters
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <article key={item.id} className="card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <VegDot isVeg={item.isVegetarian} />
                    <h2 className="text-sm font-semibold text-stone-900">{item.name}</h2>
                  </div>
                  <span className="whitespace-nowrap text-sm font-semibold text-stone-900">
                    {formatCurrency(item.price)}
                  </span>
                </div>
                <p className="mt-2 text-sm text-stone-500">{item.description}</p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                  <span className="rounded-full bg-stone-100 px-2 py-0.5">{item.category.name}</span>
                  <span>{item.prepMinutes} min prep</span>
                  {item.isSpicy ? <span className="text-rose-600">Spicy</span> : null}
                  {!item.isAvailable ? (
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-rose-700">Sold out</span>
                  ) : null}
                </div>
              </div>
              <form action={addToCart} className="mt-4">
                <input type="hidden" name="itemId" value={item.id} />
                <input type="hidden" name="returnTo" value={buildHref(activeCategory)} />
                <button type="submit" disabled={!item.isAvailable} className="btn-primary btn-sm w-full">
                  {item.isAvailable ? "Add to cart" : "Unavailable"}
                </button>
              </form>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
