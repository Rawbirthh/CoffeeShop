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
    <footer className="border-t bg-background">
      <div className="mx-auto grid max-w-5xl gap-10 px-6 py-10 md:grid-cols-3">
        <div className="space-y-3">
          <p className="text-base font-semibold tracking-tight text-foreground">{settings.siteName}</p>
          {settings.tagline ? (
            <p className="max-w-sm text-sm leading-6 text-muted-foreground">{settings.tagline}</p>
          ) : null}
          {contact.temporaryNotice ? (
            <p className="max-w-sm rounded-md border bg-muted/30 px-3 py-2 text-sm text-foreground">
              {contact.temporaryNotice}
            </p>
          ) : null}
        </div>

        <div className="space-y-3">
          <p className="text-sm font-medium text-foreground">Contact</p>
          {hasContactDetails ? (
            <ul className="space-y-2 text-sm text-muted-foreground">
              {contact.address ? <li className="whitespace-pre-line">{contact.address}</li> : null}
              {contact.phone ? (
                <li>
                  <a
                    href={`tel:${contact.phone.replace(/[^\d+]/g, "")}`}
                    className="hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {contact.phone}
                  </a>
                </li>
              ) : null}
              {contact.email ? (
                <li>
                  <a
                    href={`mailto:${contact.email}`}
                    className="hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                    className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>

        <div className="space-y-3">
          <p className="text-sm font-medium text-foreground">Opening hours</p>
          <ul className="space-y-1 text-sm text-muted-foreground">
            {contact.openingHours.map((hour) => (
              <li key={hour.dayOfWeek} className="flex items-baseline justify-between gap-4">
                <span>{hour.label}</span>
                <span className="text-right">
                  {hour.isClosed ? "Closed" : `${formatHour(hour.openTime)} - ${formatHour(hour.closeTime)}`}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">Times shown in {contact.timezone}.</p>
        </div>
      </div>

      <div className="border-t">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-6 py-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} {settings.siteName}. All rights reserved.</p>
          {/* Discreet utility link; not a primary public nav item. */}
          <Link
            href="/login"
            className="hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
