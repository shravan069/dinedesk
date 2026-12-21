import { prisma } from "@/lib/db";
import { requireRole } from "@/lib/auth";
import { formatCurrency } from "@/lib/format";
import { Badge, SectionHeader, VegDot } from "@/components/ui";
import { createCategory, createMenuItem, deleteMenuItem, toggleMenuItem } from "../actions";

type SearchParams = { error?: string };

export default async function AdminMenuPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  await requireRole(["ADMIN"], "/admin/menu");
  const params = await searchParams;

  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { items: { orderBy: { name: "asc" } } },
  });

  const totalItems = categories.reduce((sum, category) => sum + category.items.length, 0);
  const unavailable = categories.reduce(
    (sum, category) => sum + category.items.filter((item) => !item.isAvailable).length,
    0,
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-stone-900">Menu</h1>
        <p className="mt-1 text-sm text-stone-500">
          {totalItems} dishes across {categories.length} categories - {unavailable} currently unavailable.
        </p>
      </div>

      {params.error ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {params.error}
        </div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {categories.map((category) => (
            <section key={category.id} className="card">
              <div className="flex items-center justify-between border-b border-stone-100 px-5 py-4">
                <div>
                  <h2 className="text-sm font-semibold text-stone-900">{category.name}</h2>
                  <p className="text-xs text-stone-500">
                    /{category.slug} - {category.items.length} dishes
                  </p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-stone-100">
                      <th className="th">Dish</th>
                      <th className="th">Price</th>
                      <th className="th">Prep</th>
                      <th className="th">Status</th>
                      <th className="th">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {category.items.map((item) => (
                      <tr key={item.id}>
                        <td className="td">
                          <div className="flex items-center gap-2">
                            <VegDot isVeg={item.isVegetarian} />
                            <div>
                              <p className="font-medium text-stone-900">{item.name}</p>
                              <p className="max-w-sm text-xs text-stone-500">{item.description}</p>
                            </div>
                          </div>
                        </td>
                        <td className="td">{formatCurrency(item.price)}</td>
                        <td className="td text-xs text-stone-500">{item.prepMinutes} min</td>
                        <td className="td">
                          <Badge
                            className={
                              item.isAvailable ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-700"
                            }
                          >
                            {item.isAvailable ? "Available" : "Unavailable"}
                          </Badge>
                        </td>
                        <td className="td">
                          <div className="flex items-center gap-2">
                            <form action={toggleMenuItem}>
                              <input type="hidden" name="itemId" value={item.id} />
                              <button type="submit" className="btn-secondary btn-sm">
                                {item.isAvailable ? "Mark sold out" : "Mark available"}
                              </button>
                            </form>
                            <form action={deleteMenuItem}>
                              <input type="hidden" name="itemId" value={item.id} />
                              <button type="submit" className="text-xs font-medium text-stone-500 hover:text-rose-600">
                                Delete
                              </button>
                            </form>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {category.items.length === 0 ? (
                      <tr>
                        <td className="td text-stone-500" colSpan={5}>
                          No dishes in this category yet.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </div>

        <div className="space-y-6">
          <section className="card p-5">
            <SectionHeader title="Add a dish" />
            <form action={createMenuItem} className="space-y-3">
              <div>
                <label className="label" htmlFor="name">
                  Name
                </label>
                <input id="name" name="name" className="input" required />
              </div>
              <div>
                <label className="label" htmlFor="description">
                  Description
                </label>
                <textarea id="description" name="description" rows={2} className="input" required />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="price">
                    Price (INR)
                  </label>
                  <input id="price" name="price" type="number" min={1} step="1" className="input" required />
                </div>
                <div>
                  <label className="label" htmlFor="prepMinutes">
                    Prep (min)
                  </label>
                  <input id="prepMinutes" name="prepMinutes" type="number" min={1} max={120} defaultValue={15} className="input" />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="categoryId">
                  Category
                </label>
                <select id="categoryId" name="categoryId" className="input" required>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-sm text-stone-600">
                <input type="checkbox" name="isVegetarian" className="h-4 w-4" /> Vegetarian
              </label>
              <label className="flex items-center gap-2 text-sm text-stone-600">
                <input type="checkbox" name="isSpicy" className="h-4 w-4" /> Spicy
              </label>
              <button type="submit" className="btn-primary w-full">
                Add dish
              </button>
            </form>
          </section>

          <section className="card p-5">
            <SectionHeader title="Add a category" />
            <form action={createCategory} className="space-y-3">
              <div>
                <label className="label" htmlFor="categoryName">
                  Name
                </label>
                <input id="categoryName" name="name" className="input" required />
              </div>
              <div>
                <label className="label" htmlFor="categoryDescription">
                  Description
                </label>
                <input id="categoryDescription" name="description" className="input" />
              </div>
              <div>
                <label className="label" htmlFor="sortOrder">
                  Sort order
                </label>
                <input id="sortOrder" name="sortOrder" type="number" defaultValue={categories.length + 1} className="input" />
              </div>
              <button type="submit" className="btn-secondary w-full">
                Add category
              </button>
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
