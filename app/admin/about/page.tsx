import { AboutForm } from "@/components/admin/about-form";
import { getOrCreateAboutContent } from "@/models/about";
import { listMedia } from "@/models/media";
import { requireAdmin } from "@/lib/session";

type Props = {
  searchParams: Promise<{ saved?: string }>;
};

export default async function AdminAboutPage({ searchParams }: Props) {
  await requireAdmin(); // every admin page starts with this line

  const params = await searchParams;
  const [content, media] = await Promise.all([
    getOrCreateAboutContent(),
    listMedia({ take: 100 }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Content</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">About page</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Manage the public About page story, mission, values, and ordered story sections.
          Empty optional blocks stay off the public page.
        </p>
      </div>

      {params.saved === "1" ? (
        <p className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          About page content saved.
        </p>
      ) : null}

      <AboutForm content={content} media={media} />
    </div>
  );
}