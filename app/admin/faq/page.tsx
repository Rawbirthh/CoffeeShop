import Link from "next/link";
import { requireAdmin } from "@/lib/session";
import { getFaqEntryById, listFaqEntries } from "@/models/faq";
import { removeFaqEntry, reorderFaqEntry, toggleFaqEntryVisible } from "@/actions/faq";
import { FaqForm } from "@/components/admin/faq-form";
import { Button, buttonVariants } from "@/components/ui/button";

type Props = {
  searchParams: Promise<{ edit?: string }>;
};

export default async function AdminFaqPage({ searchParams }: Props) {
  await requireAdmin(); // every admin page starts with this line

  const { edit } = await searchParams;
  const editId = Number(edit);
  const selectedId = Number.isInteger(editId) && editId > 0 ? editId : null;

  const [faqEntries, selectedEntry] = await Promise.all([
    listFaqEntries({ take: 200 }),
    selectedId ? getFaqEntryById(selectedId) : Promise.resolve(null),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Content</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">FAQ</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Manage frequently asked questions shown on the public FAQ page. Keep answers short, factual, and easy
          to update.
        </p>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
        <section className="rounded-lg border p-5">
          <div className="mb-5 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-foreground">
                {selectedEntry ? "Edit FAQ" : "New FAQ"}
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {selectedEntry
                  ? "Update the selected question and answer."
                  : "Add a question customers ask often."}
              </p>
            </div>
            {selectedEntry ? (
              <Link href="/admin/faq" className={buttonVariants({ variant: "outline", size: "sm" })}>
                New FAQ
              </Link>
            ) : null}
          </div>

          <FaqForm key={selectedEntry?.id ?? "new"} faqEntry={selectedEntry ?? undefined} />
        </section>

        <section className="space-y-4">
          {faqEntries.length === 0 ? (
            <div className="rounded-lg border border-dashed p-8">
              <p className="text-sm font-medium text-foreground">No FAQ entries yet.</p>
              <p className="mt-2 text-sm text-muted-foreground">
                Add your first question using the form on the left.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="min-w-full text-left text-sm">
                <thead className="bg-secondary/40 text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3 font-medium">Question</th>
                    <th className="px-4 py-3 font-medium">Order</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {faqEntries.map((item) => {
                    const isEditing = selectedEntry?.id === item.id;

                    return (
                      <tr key={item.id} className={`border-t align-top ${isEditing ? "bg-secondary/20" : ""}`}>
                        <td className="px-4 py-3">
                          <p className="font-medium text-foreground">{item.question}</p>
                          <p className="mt-2 max-w-md whitespace-pre-line text-sm leading-6 text-muted-foreground">
                            {item.answer}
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
                              href={`/admin/faq?edit=${item.id}`}
                              className={buttonVariants({ variant: isEditing ? "default" : "outline", size: "sm" })}
                            >
                              {isEditing ? "Editing" : "Edit"}
                            </Link>

                            <form action={toggleFaqEntryVisible}>
                              <input type="hidden" name="id" value={item.id} />
                              <Button type="submit" variant="ghost" size="sm">
                                {item.isVisible ? "Hide" : "Show"}
                              </Button>
                            </form>

                            <form action={reorderFaqEntry}>
                              <input type="hidden" name="id" value={item.id} />
                              <input type="hidden" name="direction" value="up" />
                              <Button type="submit" variant="ghost" size="sm" aria-label={`Move FAQ ${item.id} up`}>
                                Up
                              </Button>
                            </form>

                            <form action={reorderFaqEntry}>
                              <input type="hidden" name="id" value={item.id} />
                              <input type="hidden" name="direction" value="down" />
                              <Button type="submit" variant="ghost" size="sm" aria-label={`Move FAQ ${item.id} down`}>
                                Down
                              </Button>
                            </form>

                            <form action={removeFaqEntry}>
                              <input type="hidden" name="id" value={item.id} />
                              <Button type="submit" variant="destructive" size="sm">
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
