import Link from "next/link";
import type { PublicShopContact } from "@/models/shop-contact";
import type { PublicSiteSettings } from "@/models/site-settings";

function formatHour(value: string | null): string {
  return value ?? "";
}

export function SiteFooter({
  settings,
  contact,
}: {
  settings: PublicSiteSettings;
  contact: PublicShopContact;
}) {
  const socialLinks = [
    { label: "Facebook", href: contact.facebookUrl },
    { label: "Instagram", href: contact.instagramUrl },
    { label: "TikTok", href: contact.tiktokUrl },
    { label: "X", href: contact.xUrl },
  ].filter((item) => item.href.trim() !== "");

  const hasContactDetails =
    contact.phone.trim() !== "" ||
    contact.email.trim() !== "" ||
    contact.address.trim() !== "";

  return (
    <footer className="border-t border-border/80 bg-secondary/20">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="space-y-4">
          <p className="font-heading text-2xl font-semibold tracking-tight text-foreground">{settings.siteName}</p>
          {settings.tagline ? (
            <p className="max-w-sm text-sm leading-7 text-muted-foreground">{settings.tagline}</p>
          ) : null}
          {contact.temporaryNotice ? (
            <p className="max-w-sm rounded-lg border bg-background/70 px-4 py-3 text-sm leading-6 text-foreground">
              {contact.temporaryNotice}
            </p>
          ) : null}
        </div>

        <div className="space-y-4">
          <p className="text-sm font-semibold text-foreground">Visit or contact</p>
          {hasContactDetails ? (
            <ul className="space-y-2 text-sm leading-6 text-muted-foreground">
              {contact.address ? <li className="whitespace-pre-line">{contact.address}</li> : null}
              {contact.phone ? (
                <li>
                  <a
                    href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}
                    className="transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {contact.phone}
                  </a>
                </li>
              ) : null}
              {contact.email ? (
                <li>
                  <a
                    href={`mailto:${contact.email}`}
                    className="transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {contact.email}
                  </a>
                </li>
              ) : null}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">Contact details coming soon.</p>
          )}

          {socialLinks.length > 0 ? (
            <ul className="flex flex-wrap gap-x-4 gap-y-2 text-sm">
              {socialLinks.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="text-muted-foreground underline decoration-border underline-offset-4 transition-colors duration-200 hover:text-foreground hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="space-y-4">
          <p className="text-sm font-semibold text-foreground">Opening hours</p>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {contact.openingHours.map((hour) => (
              <li key={hour.dayOfWeek} className="flex items-baseline justify-between gap-4 border-b border-border/50 pb-2 last:border-b-0 last:pb-0">
                <span>{hour.label}</span>
                <span className="text-right text-foreground/80">
                  {hour.isClosed ? "Closed" : `${formatHour(hour.openTime)} - ${formatHour(hour.closeTime)}`}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">Times shown in {contact.timezone}.</p>
        </div>
      </div>

      <div className="border-t border-border/80">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <p>© {new Date().getFullYear()} {settings.siteName}. All rights reserved.</p>
          {/* Discreet utility link; not a primary public nav item. */}
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
