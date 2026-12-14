import { PageMetadataForm } from "@/components/admin/page-metadata-form";
import { listMedia } from "@/models/media";
import { getPageMetadataForAdmin } from "@/models/page-metadata";
import { requireAdmin } from "@/lib/session";

export default async function AdminMetadataPage() {
  await requireAdmin(); // every admin page starts with this line

  const [metadata, media] = await Promise.all([getPageMetadataForAdmin(), listMedia({ take: 100 })]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Content</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Page metadata</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Manage default and page-specific titles, descriptions, and social share images for the
          public website.
        </p>
      </div>

      <PageMetadataForm metadata={metadata} media={media} />
    </div>
  );
}
