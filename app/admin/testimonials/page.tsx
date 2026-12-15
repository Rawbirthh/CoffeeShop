import Image from "next/image";
import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { getTestimonialById, listTestimonials } from "@/models/testimonial";
import { listMedia } from "@/models/media";
import { removeTestimonial, reorderTestimonial, toggleTestimonialVisible } from "@/actions/testimonial";
import { TestimonialForm } from "@/components/admin/testimonial-form";
import { Button, buttonVariants } from "@/components/ui/button";

type Props = {
  searchParams: Promise<{ edit?: string }>;
};

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

export default async function AdminTestimonialsPage({ searchParams }: Props) {
  await requireAdmin(); // every admin page starts with this line

  const { edit } = await searchParams;
  const editId = Number(edit);
  const selectedId = Number.isInteger(editId) && editId > 0 ? editId : null;

  const [testimonials, media, selectedTestimonial] = await Promise.all([
    listTestimonials({ take: 200 }),
    listMedia({ take: 100 }),
    selectedId ? getTestimonialById(selectedId) : Promise.resolve(null),
  ]);

  const mediaById = new Map(media.map((item) => [item.id, item]));

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Content</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Testimonials</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Manage curated customer quotes shown on the public homepage. Add a quote, optional context, and an
          optional photo from the Media Library.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <section className="rounded-lg border p-5">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {selectedTestimonial ? "Edit testimonial" : "New testimonial"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {selectedTestimonial
                  ? "Update the selected testimonial. Removing it does not delete the image from the Media Library."
                  : "Add a customer quote to show on the homepage."}
              </p>
            </div>
            {selectedTestimonial ? (
              <Link href="/admin/testimonials" className={buttonVariants({ variant: "outline", size: "sm" })}>
                New testimonial
              </Link>
            ) : null}
          </div>

          <TestimonialForm
            key={selectedTestimonial?.id ?? "new"}
            testimonial={selectedTestimonial ?? undefined}
            media={media}
          />
        </section>

        <section className="space-y-4">
          {testimonials.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8">
              <p className="text-sm font-medium text-foreground">No testimonials yet.</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Add your first customer quote using the form on the left.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-secondary/40 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Photo</th>
                    <th className="px-4 py-3 font-medium">Testimonial</th>
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {testimonials.map((item) => {
                    const image = item.imageMediaId ? mediaById.get(item.imageMediaId) : null;
                    const isEditing = selectedTestimonial?.id === item.id;

                    return (
                      <tr key={item.id} className={`border-t align-top ${isEditing ? "bg-secondary/20" : ""}`}>
                        <td className="px-4 py-3">
                          {image ? (
                            <Image
                              src={mediaPath(image.storedFilename)}
                              alt={image.altText || `Photo of ${item.name}`}
                              width={56}
                              height={56}
                              className="h-14 w-14 rounded-full object-cover"
                              unoptimized
                            />
                          ) : (
                            <div className="flex h-14 w-14 items-center justify-center rounded-full border bg-secondary/30 text-xs text-muted-foreground">
                              None
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">{item.name}</p>
                          {item.roleLabel ? (
                            <p className="mt-0.5 text-xs text-muted-foreground">{item.roleLabel}</p>
                          ) : null}
                          <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                            “{item.quote}”
                          </p>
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
                              href={`/admin/testimonials?edit=${item.id}`}
                              className={buttonVariants({ variant: isEditing ? "default" : "outline", size: "sm" })}
                            >
                              {isEditing ? "Editing" : "Edit"}
                            </Link>

                            <form action={toggleTestimonialVisible}>
                              <input type="hidden" name="id" value={item.id} />
                              <Button type="submit" variant="ghost" size="sm">
                                {item.isVisible ? "Hide" : "Show"}
                              </Button>
                            </form>

                            <form action={reorderTestimonial}>
                              <input type="hidden" name="id" value={item.id} />
                              <input type="hidden" name="direction" value="up" />
                              <Button type="submit" variant="ghost" size="sm" aria-label={`Move testimonial ${item.id} up`}>
                                Up
                              </Button>
                            </form>

                            <form action={reorderTestimonial}>
                              <input type="hidden" name="id" value={item.id} />
                              <input type="hidden" name="direction" value="down" />
                              <Button type="submit" variant="ghost" size="sm" aria-label={`Move testimonial ${item.id} down`}>
                                Down
                              </Button>
                            </form>

                            <form action={removeTestimonial}>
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
