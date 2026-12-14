import { HomepageForm } from "@/components/admin/homepage-form";
import { listMedia } from "@/models/media";
import { getOrCreateHomepageContent, listEligibleFeaturedMenuItems } from "@/models/homepage";
import { requireAdmin } from "@/lib/session";

type Props = {
  searchParams: Promise<{ saved?: string }>;
};

export default async function AdminHomepagePage({ searchParams }: Props) {
  await requireAdmin(); // every admin page starts with this line

  const params = await searchParams;
  const [content, media, eligibleItems] = await Promise.all([
    getOrCreateHomepageContent(),
    listMedia({ take: 100 }),
    listEligibleFeaturedMenuItems(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Content</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Homepage</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Manage the public homepage hero, announcement, featured menu items, and intro section.
          Hidden sections stay out of the public page.
        </p>
      </div>

      {params.saved === "1" ? (
        <p className="rounded-md border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          Homepage content saved.
        </p>
      ) : null}

      <HomepageForm content={content} media={media} eligibleItems={eligibleItems} />
    </div>
  );
}
