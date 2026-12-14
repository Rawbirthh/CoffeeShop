import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { getCategoryById, listCategories } from "@/models/category";
import { listMedia } from "@/models/media";
import { reorderCategory, toggleCategoryActive } from "@/actions/category";
import { CategoryForm } from "@/components/admin/category-form";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  searchParams: Promise<{ q?: string; edit?: string }>;
};

export default async function AdminCategoriesPage({ searchParams }: Props) {
  await requireAdmin(); // every admin page starts with this line

  const { q, edit } = await searchParams;
  const query = q?.trim() ?? "";
  const editId = Number(edit);
  const selectedId = Number.isInteger(editId) && editId > 0 ? editId : null;

  const [categories, media, selectedCategory] = await Promise.all([
    listCategories({ query, take: 200 }),
    listMedia({ take: 100 }),
    selectedId ? getCategoryById(selectedId) : Promise.resolve(null),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Content</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Menu categories</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Create and organize the categories used by your menu. Inactive categories stay in admin but
          are hidden from the public menu.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <section className="rounded-lg border p-5">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {selectedCategory ? "Edit category" : "New category"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {selectedCategory
                  ? `Editing "${selectedCategory.name}". Save changes or switch back to a new category.`
                  : "Add a category to organize menu items."}
              </p>
            </div>
            {selectedCategory ? (
              <Link href="/admin/categories" className={buttonVariants({ variant: "outline", size: "sm" })}>
                New category
              </Link>
            ) : null}
          </div>

          <CategoryForm key={selectedCategory?.id ?? "new"} category={selectedCategory ?? undefined} media={media} />
        </section>

        <section className="space-y-4">
          <form className="flex max-w-md gap-2" role="search">
            <Input name="q" defaultValue={query} placeholder="Search categories..." aria-label="Search categories" />
            {selectedCategory ? <input type="hidden" name="edit" value={selectedCategory.id} /> : null}
            <Button type="submit" variant="outline">
              Search
            </Button>
          </form>

          {categories.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8">
              <p className="text-sm font-medium text-foreground">No categories found.</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {query ? "Try a different search term." : "Create your first category using the form on the left."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-secondary/40 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Name</th>
                    <th className="px-4 py-3 font-medium">Slug</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((category) => {
                    const editHref = `/admin/categories?edit=${category.id}${query ? `&q=${encodeURIComponent(query)}` : ""}`;
                    const isEditing = selectedCategory?.id === category.id;

                    return (
                      <tr key={category.id} className={`border-t align-top ${isEditing ? "bg-secondary/20" : ""}`}>
                        <td className="px-4 py-3 text-muted-foreground">{category.displayOrder}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-foreground">{category.name}</div>
                          {category.description ? (
                            <p className="mt-1 max-w-xs text-xs text-muted-foreground">{category.description}</p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{category.slug}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-xs ${
                              category.isActive
                                ? "border-transparent bg-secondary text-foreground"
                                : "text-muted-foreground"
                            }`}
                          >
                            {category.isActive ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <Link
                              href={editHref}
                              className={buttonVariants({ variant: isEditing ? "default" : "outline", size: "sm" })}
                            >
                              {isEditing ? "Editing" : "Edit"}
                            </Link>

                            <form action={toggleCategoryActive}>
                              <input type="hidden" name="id" value={category.id} />
                              <Button type="submit" variant="ghost" size="sm">
                                {category.isActive ? "Deactivate" : "Activate"}
                              </Button>
                            </form>

                            <form action={reorderCategory}>
                              <input type="hidden" name="id" value={category.id} />
                              <input type="hidden" name="direction" value="up" />
                              <Button type="submit" variant="ghost" size="sm" aria-label={`Move ${category.name} up`}>
                                Up
                              </Button>
                            </form>

                            <form action={reorderCategory}>
                              <input type="hidden" name="id" value={category.id} />
                              <input type="hidden" name="direction" value="down" />
                              <Button type="submit" variant="ghost" size="sm" aria-label={`Move ${category.name} down`}>
                                Down
                              </Button>
                            </form>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
