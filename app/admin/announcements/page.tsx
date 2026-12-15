import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { getAnnouncementById, listAnnouncements } from "@/models/announcement";
import { listMedia } from "@/models/media";
import { removeAnnouncement, reorderAnnouncement, toggleAnnouncementVisible } from "@/actions/announcement";
import { AnnouncementForm } from "@/components/admin/announcement-form";
import { Button, buttonVariants } from "@/components/ui/button";

type Props = {
  searchParams: Promise<{ edit?: string }>;
};

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

export default async function AdminAnnouncementsPage({ searchParams }: Props) {
  await requireAdmin(); // every admin page starts with this line

  const { edit } = await searchParams;
  const editId = Number(edit);
  const selectedId = Number.isInteger(editId) && editId > 0 ? editId : null;

  const [announcements, media, selectedAnnouncement] = await Promise.all([
    listAnnouncements({ take: 200 }),
    listMedia({ take: 100 }),
    selectedId ? getAnnouncementById(selectedId) : Promise.resolve(null),
  ]);

  const mediaById = new Map(media.map((item) => [item.id, item]));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Content</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Announcements</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Manage announcements, events, and promotions shown on the public homepage. Add a title, description,
          optional date/time text, optional image, and optional button link.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <section className="rounded-lg border p-5">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {selectedAnnouncement ? "Edit announcement" : "New announcement"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {selectedAnnouncement
                  ? "Update the selected announcement. Removing it does not delete the image from the Media Library."
                  : "Add an announcement, event, or promotion for the homepage."}
              </p>
            </div>
            {selectedAnnouncement ? (
              <Link href="/admin/announcements" className={buttonVariants({ variant: "outline", size: "sm" })}>
                New announcement
              </Link>
            ) : null}
          </div>

          <AnnouncementForm
            key={selectedAnnouncement?.id ?? "new"}
            announcement={selectedAnnouncement ?? undefined}
            media={media}
          />
        </section>

        <section className="space-y-4">
          {announcements.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8">
              <p className="text-sm font-medium text-foreground">No announcements yet.</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Add your first announcement using the form on the left.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-secondary/40 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Image</th>
                    <th className="px-4 py-3 font-medium">Announcement</th>
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {announcements.map((item) => {
                    const image = item.imageMediaId ? mediaById.get(item.imageMediaId) : null;
                    const isEditing = selectedAnnouncement?.id === item.id;

                    return (
                      <tr key={item.id} className={`border-t align-top ${isEditing ? "bg-secondary/20" : ""}`}>
                        <td className="px-4 py-3">
                          {image ? (
                            <Image
                              src={mediaPath(image.storedFilename)}
                              alt={image.altText || `Image for ${item.title}`}
                              width={72}
                              height={56}
                              className="h-14 w-18 rounded object-cover"
                              unoptimized
                            />
                          ) : (
                            <div className="flex h-14 w-18 items-center justify-center rounded border bg-secondary/30 text-xs text-muted-foreground">
                              None
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">{item.title}</p>
                          {item.eventDateText ? (
                            <p className="mt-0.5 text-xs text-muted-foreground">{item.eventDateText}</p>
                          ) : null}
                          <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                            {item.description}
                          </p>
                          {item.ctaLabel && item.ctaHref ? (
                            <p className="mt-2 text-xs text-muted-foreground">
                              Button: {item.ctaLabel} ({item.ctaHref})
                            </p>
                          ) : null}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">{item.displayOrder}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-xs ${
                              item.isVisible
                                ? "border-transparent bg-secondary text-foreground"
                                : "text-muted-foreground"
                            }`}
                          >
                            {item.isVisible ? "Visible" : "Hidden"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            <Link
                              href={`/admin/announcements?edit=${item.id}`}
                              className={buttonVariants({ variant: isEditing ? "default" : "outline", size: "sm" })}
                            >
                              {isEditing ? "Editing" : "Edit"}
                            </Link>

                            <form action={toggleAnnouncementVisible}>
                              <input type="hidden" name="id" value={item.id} />
                              <Button type="submit" variant="ghost" size="sm">
                                {item.isVisible ? "Hide" : "Show"}
                              </Button>
                            </form>

                            <form action={reorderAnnouncement}>
                              <input type="hidden" name="id" value={item.id} />
                              <input type="hidden" name="direction" value="up" />
                              <Button type="submit" variant="ghost" size="sm" aria-label={`Move announcement ${item.id} up`}>
                                Up
                              </Button>
                            </form>

                            <form action={reorderAnnouncement}>
                              <input type="hidden" name="id" value={item.id} />
                              <input type="hidden" name="direction" value="down" />
                              <Button type="submit" variant="ghost" size="sm" aria-label={`Move announcement ${item.id} down`}>
                                Down
                              </Button>
                            </form>

                            <form action={removeAnnouncement}>
                              <input type="hidden" name="id" value={item.id} />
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
