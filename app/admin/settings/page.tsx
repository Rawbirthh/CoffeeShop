import { SiteSettingsForm } from "@/components/admin/site-settings-form";
import { listMedia } from "@/models/media";
import { getOrCreateSiteSettings } from "@/models/site-settings";
import { requireAdmin } from "@/lib/session";

export default async function AdminSettingsPage() {
  await requireAdmin(); // every admin page starts with this line

  const [settings, media] = await Promise.all([
    getOrCreateSiteSettings(),
    listMedia({ take: 100 }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Content</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">Site settings</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Manage the coffee shop name, branding images, and simple brand colors used across the
          website.
        </p>
      </div>

      <SiteSettingsForm settings={settings} media={media} />
    </div>
  );
}
