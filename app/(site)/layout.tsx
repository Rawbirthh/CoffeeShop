import Image from "next/image";
import Link from "next/link";
import { getPublicSiteSettings } from "@/models/site-settings";

// CMS-driven public content is loaded from the database; skip build-time prerender.
export const dynamic = "force-dynamic";

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

// Shared chrome for the public pages (the root layout owns <html>/<body>).
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const settings = await getPublicSiteSettings();

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-4">
          <Link href="/" className="flex items-center gap-3 text-lg font-semibold tracking-tight">
            {settings.logoMedia ? (
              <Image
                src={mediaPath(settings.logoMedia.storedFilename)}
                alt={settings.logoMedia.altText || `${settings.siteName} logo`}
                width={36}
                height={36}
                className="h-9 w-9 rounded-md object-cover"
                unoptimized
              />
            ) : null}
            <span>{settings.siteName}</span>
          </Link>
          <nav className="text-sm text-muted-foreground">
            <Link href="/login" className="hover:text-foreground">
              Admin sign in
            </Link>
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t py-6 text-center text-sm text-muted-foreground">
        {settings.siteName}
      </footer>
    </div>
  );
}
