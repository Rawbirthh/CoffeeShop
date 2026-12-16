import { MotionProvider } from "@/components/site/motion-provider";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { getEnabledPublicNavItems } from "@/components/site/public-nav";
import { getPublicShopContact } from "@/models/shop-contact";
import { getPublicSiteSettings } from "@/models/site-settings";

// CMS-driven public content is loaded from the database; skip build-time prerender.
export const dynamic = "force-dynamic";

// Shared chrome for the public pages (the root layout owns <html>/<body>).
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [settings, contact] = await Promise.all([
    getPublicSiteSettings(),
    getPublicShopContact(),
  ]);
  const navItems = getEnabledPublicNavItems();

  return (
    <MotionProvider>
      <div className="public-scroll flex min-h-screen flex-col">
        {/* Skip link for keyboard users; becomes visible on focus. */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-foreground focus:shadow-sm focus:ring-2 focus:ring-ring"
        >
          Skip to content
        </a>
        <SiteHeader settings={settings} navItems={navItems} />
        <main id="main-content" className="flex-1">
          {children}
        </main>
        <SiteFooter settings={settings} contact={contact} />
      </div>
    </MotionProvider>
  );
}
