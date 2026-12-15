import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { listCategories } from "@/models/category";
import { listMedia } from "@/models/media";
import { getMenuItemById, listMenuItems } from "@/models/menu-item";
import {
  archiveMenuItem,
  reorderMenuItem,
  toggleMenuItemAvailability,
  toggleMenuItemFeatured,
  toggleMenuItemVisibility,
  unarchiveMenuItem,
} from "@/actions/menu-item";
import { MenuItemForm, type MenuItemFormValue } from "@/components/admin/menu-item-form";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Props = {
  searchParams: Promise<{
    q?: string;
    category?: string;
    visibility?: string;
    availability?: string;
    archived?: string;
    edit?: string;
  }>;
};

function formatPrice(value: unknown, currency: string): string {
  const amount = typeof value === "object" && value !== null && "toString" in value
    ? Number((value as { toString(): string }).toString())
    : Number(value);
  if (!Number.isFinite(amount)) return `${currency} 0.00`;
  return `${currency} ${amount.toFixed(2)}`;
}

function toFormValue(item: {
  id: number;
  name: string;
  slug: string;
  shortDescription: string;
  longDescription: string;
  price: unknown;
  currency: string;
  categoryId: number;
  imageMediaId: number | null;
  isVisible: boolean;
  isAvailable: boolean;
  isFeatured: boolean;
  isSeasonalSpecial: boolean;
  highlightLabel: string;
  isArchived: boolean;
  displayOrder: number;
}): MenuItemFormValue {
  return {
    ...item,
    price:
      typeof item.price === "object" && item.price !== null && "toString" in item.price
        ? (item.price as { toString(): string }).toString()
        : String(item.price),
  };
}

export default async function AdminMenuItemsPage({ searchParams }: Props) {
  await requireAdmin(); // every admin page starts with this line

  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const categoryId = Number(params.category);
  const selectedCategoryId = Number.isInteger(categoryId) && categoryId > 0 ? categoryId : null;
  const visibility = params.visibility === "visible" || params.visibility === "hidden" ? params.visibility : "all";
  const availability = params.availability === "available" || params.availability === "unavailable" ? params.availability : "all";
  const archived = params.archived === "archived" || params.archived === "all" ? params.archived : "active";
  const editId = Number(params.edit);
  const selectedId = Number.isInteger(editId) && editId > 0 ? editId : null;

  const [items, categories, media, selectedItem] = await Promise.all([
    listMenuItems({
      query,
      categoryId: selectedCategoryId,
      visibility,
      availability,
      archived,
      take: 200,
    }),
    listCategories({ take: 200 }),
    listMedia({ take: 100 }),
    selectedId ? getMenuItemById(selectedId) : Promise.resolve(null),
  ]);

  const categoryNameById = new Map(categories.map((category) => [category.id, category.name]));

  const filterParams = new URLSearchParams();
  if (query) filterParams.set("q", query);
  if (selectedCategoryId) filterParams.set("category", String(selectedCategoryId));
  if (visibility !== "all") filterParams.set("visibility", visibility);
  if (availability !== "all") filterParams.set("availability", availability);
  if (archived !== "active") filterParams.set("archived", archived);
  const preservedFilters = filterParams.toString();

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Content</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Menu items</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Manage menu products, prices, photos, and availability. Archived items stay out of the public menu.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,440px)_minmax(0,1fr)]">
        <section className="rounded-lg border p-5">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {selectedItem ? "Edit menu item" : "New menu item"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {selectedItem
                  ? `Editing "${selectedItem.name}". Save changes or switch back to a new item.`
                  : "Add a menu item with its category, price, and photo."}
              </p>
            </div>
            {selectedItem ? (
              <Link href="/admin/menu-items" className={buttonVariants({ variant: "outline", size: "sm" })}>
                New item
              </Link>
            ) : null}
          </div>

          <MenuItemForm
            key={selectedItem?.id ?? "new"}
            item={selectedItem ? toFormValue(selectedItem) : undefined}
            categories={categories}
            media={media}
          />
        </section>

        <section className="space-y-4">
          <form className="grid gap-2 rounded-lg border p-3 md:grid-cols-2 xl:grid-cols-5" role="search">
            <Input name="q" defaultValue={query} placeholder="Search items..." aria-label="Search menu items" />
            <select name="category" defaultValue={selectedCategoryId ? String(selectedCategoryId) : ""} className="border-input bg-background h-10 rounded-md border px-3 text-sm" aria-label="Filter by category">
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                  {!category.isActive ? " (inactive)" : ""}
                </option>
              ))}
            </select>
            <select name="visibility" defaultValue={visibility} className="border-input bg-background h-10 rounded-md border px-3 text-sm" aria-label="Filter by visibility">
              <option value="all">All visibility</option>
              <option value="visible">Visible</option>
              <option value="hidden">Hidden</option>
            </select>
            <select name="availability" defaultValue={availability} className="border-input bg-background h-10 rounded-md border px-3 text-sm" aria-label="Filter by availability">
              <option value="all">All availability</option>
              <option value="available">Available</option>
              <option value="unavailable">Unavailable</option>
            </select>
            <div className="flex gap-2">
              <select name="archived" defaultValue={archived} className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm" aria-label="Filter by archive state">
                <option value="active">Active items</option>
                <option value="archived">Archived</option>
                <option value="all">All items</option>
              </select>
              <Button type="submit" variant="outline">Filter</Button>
            </div>
            {selectedItem ? <input type="hidden" name="edit" value={selectedItem.id} /> : null}
          </form>

          {items.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8">
              <p className="text-sm font-medium text-foreground">No menu items found.</p>
              <p className="mt-2 text-sm text-muted-foreground">
                {query || selectedCategoryId || visibility !== "all" || availability !== "all" || archived !== "active"
                  ? "Try different filters."
                  : "Create your first menu item using the form on the left."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-secondary/40 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Item</th>
                    <th className="px-4 py-3 font-medium">Category</th>
                    <th className="px-4 py-3 font-medium">Price</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => {
                    const editHref = `/admin/menu-items?edit=${item.id}${preservedFilters ? `&${preservedFilters}` : ""}`;
                    const isEditing = selectedItem?.id === item.id;
                    return (
                      <tr key={item.id} className={`border-t align-top ${isEditing ? "bg-secondary/20" : ""}`}>
                        <td className="px-4 py-3 text-muted-foreground">{item.displayOrder}</td>
                        <td className="px-4 py-3">
                          <div className="font-medium text-foreground">{item.name}</div>
                          <p className="mt-1 max-w-xs text-xs text-muted-foreground">{item.shortDescription}</p>
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{categoryNameById.get(item.categoryId) ?? "Unknown"}</td>
                        <td className="px-4 py-3 text-foreground">{formatPrice(item.price, item.currency)}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs ${item.isVisible ? "border-transparent bg-secondary text-foreground" : "text-muted-foreground"}`}>
                              {item.isVisible ? "Visible" : "Hidden"}
                            </span>
                            <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs ${item.isAvailable ? "border-transparent bg-secondary text-foreground" : "text-muted-foreground"}`}>
                              {item.isAvailable ? "Available" : "Unavailable"}
                            </span>
                            {item.isFeatured ? <span className="inline-flex rounded-full border px-2 py-0.5 text-xs text-muted-foreground">Featured</span> : null}
                            {item.isSeasonalSpecial ? (
                              <span className="inline-flex rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
                                {item.highlightLabel.trim() || "Special"}
                              </span>
                            ) : null}
                            {item.isArchived ? <span className="inline-flex rounded-full border px-2 py-0.5 text-xs text-muted-foreground">Archived</span> : null}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <Link href={editHref} className={buttonVariants({ variant: isEditing ? "default" : "outline", size: "sm" })}>
                              {isEditing ? "Editing" : "Edit"}
                            </Link>

                            {!item.isArchived ? (
                              <>
                                <form action={toggleMenuItemVisibility}>
                                  <input type="hidden" name="id" value={item.id} />
                                  <Button type="submit" variant="ghost" size="sm">{item.isVisible ? "Hide" : "Show"}</Button>
                                </form>
                                <form action={toggleMenuItemAvailability}>
                                  <input type="hidden" name="id" value={item.id} />
                                  <Button type="submit" variant="ghost" size="sm">{item.isAvailable ? "Mark unavailable" : "Mark available"}</Button>
                                </form>
                                <form action={toggleMenuItemFeatured}>
                                  <input type="hidden" name="id" value={item.id} />
                                  <Button type="submit" variant="ghost" size="sm">{item.isFeatured ? "Unfeature" : "Feature"}</Button>
                                </form>
                                <form action={reorderMenuItem}>
                                  <input type="hidden" name="id" value={item.id} />
                                  <input type="hidden" name="direction" value="up" />
                                  <Button type="submit" variant="ghost" size="sm" aria-label={`Move ${item.name} up`}>Up</Button>
                                </form>
                                <form action={reorderMenuItem}>
                                  <input type="hidden" name="id" value={item.id} />
                                  <input type="hidden" name="direction" value="down" />
                                  <Button type="submit" variant="ghost" size="sm" aria-label={`Move ${item.name} down`}>Down</Button>
                                </form>
                                <form action={archiveMenuItem}>
                                  <input type="hidden" name="id" value={item.id} />
                                  <Button type="submit" variant="ghost" size="sm">Archive</Button>
                                </form>
                              </>
                            ) : (
                              <form action={unarchiveMenuItem}>
                                <input type="hidden" name="id" value={item.id} />
                                <Button type="submit" variant="outline" size="sm">Unarchive</Button>
                              </form>
                            )}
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
