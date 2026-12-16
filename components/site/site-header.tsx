import Image from "next/image";
import Link from "next/link";
import { MobileNav } from "@/components/site/mobile-nav";
import { ScrollHeader } from "@/components/site/scroll-header";
import { ThemeToggle } from "@/components/site/theme-toggle";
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
    <ScrollHeader>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link
          href="/"
          className="flex min-h-11 items-center gap-3 rounded-sm text-foreground transition-transform duration-300 hover:scale-[1.04] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:transform-none"
        >
          {settings.logoMedia ? (
            <Image
              src={mediaPath(settings.logoMedia.storedFilename)}
              alt={settings.logoMedia.altText || `${settings.siteName} logo`}
              width={40}
              height={40}
              className="h-10 w-10 rounded-full object-cover"
              unoptimized
            />
          ) : null}
          <span className="font-heading text-2xl font-semibold tracking-tight">{settings.siteName}</span>
        </Link>

        <div className="flex items-center gap-2 sm:gap-3">
          {/* Desktop primary navigation (implemented routes only). */}
          <nav aria-label="Primary" className="hidden md:block">
            <ul className="flex items-center gap-7">
              {navItems.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group/link relative inline-flex min-h-11 items-center text-sm font-medium text-muted-foreground transition-colors duration-300 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring after:absolute after:inset-x-0 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 after:bg-primary after:transition-transform after:duration-300 hover:after:scale-x-100 focus-visible:after:scale-x-100 motion-reduce:after:transition-none"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <ThemeToggle />
          <MobileNav items={navItems} />
        </div>
      </div>
    </ScrollHeader>
  );
}
