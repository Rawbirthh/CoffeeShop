import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { getGalleryEntryById, listGalleryEntries } from "@/models/gallery";
import { listMedia } from "@/models/media";
import { removeGalleryEntry, reorderGalleryEntry, toggleGalleryEntryVisible } from "@/actions/gallery";
import { GalleryForm } from "@/components/admin/gallery-form";
import { Button, buttonVariants } from "@/components/ui/button";

type Props = {
  searchParams: Promise<{ edit?: string }>;
};

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

export default async function AdminGalleryPage({ searchParams }: Props) {
  await requireAdmin(); // every admin page starts with this line

  const { edit } = await searchParams;
  const editId = Number(edit);
  const selectedId = Number.isInteger(editId) && editId > 0 ? editId : null;

  const [entries, media, selectedEntry] = await Promise.all([
    listGalleryEntries({ take: 200 }),
    listMedia({ take: 100 }),
    selectedId ? getGalleryEntryById(selectedId) : Promise.resolve(null),
  ]);

  const mediaById = new Map(media.map((item) => [item.id, item]));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Content</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Gallery</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Manage photos for the public gallery. Add images from the Media Library, set alt text and an
          optional caption, then control visibility and order.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <section className="rounded-lg border p-5">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {selectedEntry ? "Edit gallery entry" : "New gallery entry"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {selectedEntry
                  ? "Update the selected gallery entry. Removing an entry does not delete the image from the Media Library."
                  : "Choose an image and add it to the gallery."}
              </p>
            </div>
            {selectedEntry ? (
              <Link href="/admin/gallery" className={buttonVariants({ variant: "outline", size: "sm" })}>
                New entry
              </Link>
            ) : null}
          </div>

          <GalleryForm key={selectedEntry?.id ?? "new"} entry={selectedEntry ?? undefined} media={media} />
        </section>

        <section className="space-y-4">
          {entries.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8">
              <p className="text-sm font-medium text-foreground">No gallery entries yet.</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Add your first gallery photo using the form on the left.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-secondary/40 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Preview</th>
                    <th className="px-4 py-3 font-medium">Details</th>
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((entry) => {
                    const image = mediaById.get(entry.imageMediaId);
                    const isEditing = selectedEntry?.id === entry.id;

                    return (
                      <tr key={entry.id} className={`border-t align-top ${isEditing ? "bg-secondary/20" : ""}`}>
                        <td className="px-4 py-3">
                          {image ? (
                            <Image
                              src={mediaPath(image.storedFilename)}
                              alt={entry.altText}
                              width={72}
                              height={72}
                              className="h-18 w-18 rounded object-cover"
                              unoptimized
                            />
                          ) : (
                            <div className="flex h-18 w-18 items-center justify-center rounded border bg-secondary/30 text-xs text-muted-foreground">
                              Missing
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">{entry.caption || "No caption"}</p>
                          <p className="mt-1 max-w-xs text-xs text-muted-foreground">
                            <span className="font-medium text-foreground">Alt:</span> {entry.altText}
                          </p>
                          {image ? (
                            <p className="mt-1 max-w-xs truncate text-xs text-muted-foreground">{image.originalFilename}</p>
                          ) : (
                            <p className="mt-1 text-xs text-destructive">Image reference missing.</p>
                          )}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{entry.displayOrder}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-xs ${
                              entry.isVisible
                                ? "border-transparent bg-secondary text-foreground"
                                : "text-muted-foreground"
                            }`}
                          >
                            {entry.isVisible ? "Visible" : "Hidden"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <Link
                              href={`/admin/gallery?edit=${entry.id}`}
                              className={buttonVariants({ variant: isEditing ? "default" : "outline", size: "sm" })}
                            >
                              {isEditing ? "Editing" : "Edit"}
                            </Link>

                            <form action={toggleGalleryEntryVisible}>
                              <input type="hidden" name="id" value={entry.id} />
                              <Button type="submit" variant="ghost" size="sm">
                                {entry.isVisible ? "Hide" : "Show"}
                              </Button>
                            </form>

                            <form action={reorderGalleryEntry}>
                              <input type="hidden" name="id" value={entry.id} />
                              <input type="hidden" name="direction" value="up" />
                              <Button type="submit" variant="ghost" size="sm" aria-label={`Move gallery entry ${entry.id} up`}>
                                Up
                              </Button>
                            </form>

                            <form action={reorderGalleryEntry}>
                              <input type="hidden" name="id" value={entry.id} />
                              <input type="hidden" name="direction" value="down" />
                              <Button type="submit" variant="ghost" size="sm" aria-label={`Move gallery entry ${entry.id} down`}>
                                Down
                              </Button>
                            </form>

                            <form action={removeGalleryEntry}>
                              <input type="hidden" name="id" value={entry.id} />
                              <Button type="submit" variant="ghost" size="sm">
                                Remove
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
