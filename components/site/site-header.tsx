import Image from "next/image";
import Link from "next/link";
import { MobileNav } from "@/components/site/mobile-nav";
import type { PublicNavItem } from "@/components/site/public-nav";
import type { PublicSiteSettings } from "@/models/site-settings";

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

export function SiteHeader({
  settings,
  navItems,
}: {
  settings: PublicSiteSettings;
  navItems: PublicNavItem[];
}) {
  return (
    <header className="relative border-b bg-background">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-4">
        <Link
          href="/"
          className="flex items-center gap-3 text-lg font-semibold tracking-tight text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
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

        {/* Desktop primary navigation (implemented routes only). */}
        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-6">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="text-sm text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <MobileNav items={navItems} />
      </div>
    </header>
  );
}
