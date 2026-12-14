import { MediaLibrary } from "@/components/admin/media-library";
import { listMedia } from "@/models/media";
import { requireAdmin } from "@/lib/session";

export default async function AdminMediaPage() {
  await requireAdmin(); // every admin page starts with this line

  const media = await listMedia({ take: 100 });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Content</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Media library</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Upload images for the website. Files are stored privately in this project and served only
          through a controlled media route.
        </p>
      </div>

      <MediaLibrary initialMedia={media} />
    </div>
  );
}
