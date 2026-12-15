import type { Metadata } from "next";
import { ContactForm } from "@/components/site/contact-form";
import { Reveal } from "@/components/site/reveal";
import { getPublicShopContact } from "@/models/shop-contact";
import { getPublicPageMetadataByKey } from "@/models/page-metadata";
import { getPublicSiteSettings } from "@/models/site-settings";
import { buildPageMetadata } from "@/lib/site-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const [settings, pageMeta] = await Promise.all([
    getPublicSiteSettings(),
    getPublicPageMetadataByKey("contact"),
  ]);

  return buildPageMetadata({
    page: pageMeta,
    defaultMeta: {
      title: settings.defaultMetaTitle,
      description: settings.defaultMetaDescription,
      socialImage: settings.defaultShareImage,
    },
    fallback: {
      title: "Contact",
      description: `Find ${settings.siteName}'s address, opening hours, and contact details.`,
    },
    siteName: settings.siteName,
    path: "/contact",
  });
}

function telHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

function formatTime(value: string | null): string {
  return value ?? "";
}

export default async function ContactPage() {
  const [settings, contact] = await Promise.all([
    getPublicSiteSettings(),
    getPublicShopContact(),
  ]);

  const socialLinks = [
    { label: "Facebook", href: contact.facebookUrl },
    { label: "Instagram", href: contact.instagramUrl },
    { label: "TikTok", href: contact.tiktokUrl },
    { label: "X", href: contact.xUrl },
  ].filter((item) => item.href.trim() !== "");

  const hasContactDetails = contact.phone.trim() !== "" || contact.email.trim() !== "";
  const hasAddress = contact.address.trim() !== "";
  const hasMapLink = contact.mapUrl.trim() !== "";
  const hasVisitDetails = hasAddress || hasMapLink;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:gap-14 lg:px-8 lg:py-20">
      <Reveal className="max-w-3xl space-y-5" y={20}>
        <p className="text-sm font-medium tracking-wide text-muted-foreground">{settings.siteName}</p>
        <div className="space-y-4">
          <h1 className="font-heading text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Contact &amp; location
          </h1>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            Drop by, give us a call, or send a message. Here&apos;s where to find us and when we&apos;re open.
          </p>
        </div>
      </Reveal>

      {contact.temporaryNotice ? (
        <Reveal delay={0.04}>
          <section
            aria-label="Temporary notice"
            className="rounded-2xl border bg-secondary/30 px-6 py-5 sm:px-8"
          >
            <p className="text-sm font-medium text-foreground">Notice</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">{contact.temporaryNotice}</p>
          </section>
        </Reveal>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
        <Reveal delay={0.06}>
          <section className="h-full rounded-2xl border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
            <p className="text-sm font-medium tracking-wide text-muted-foreground">Get in touch</p>
            <h2 className="mt-3 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Contact details
            </h2>

            {hasContactDetails ? (
              <dl className="mt-6 space-y-5">
                {contact.phone.trim() !== "" ? (
                  <div className="space-y-1">
                    <dt className="text-sm font-medium text-foreground">Phone</dt>
                    <dd>
                      <a
                        href={telHref(contact.phone)}
                        className="inline-flex min-h-11 items-center text-sm leading-6 text-muted-foreground underline decoration-border underline-offset-4 transition-colors duration-200 hover:text-foreground hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-base"
                      >
                        {contact.phone}
                      </a>
                    </dd>
                  </div>
                ) : null}

                {contact.email.trim() !== "" ? (
                  <div className="space-y-1">
                    <dt className="text-sm font-medium text-foreground">Email</dt>
                    <dd>
                      <a
                        href={`mailto:${contact.email}`}
                        className="inline-flex min-h-11 items-center text-sm leading-6 text-muted-foreground underline decoration-border underline-offset-4 transition-colors duration-200 hover:text-foreground hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-base"
                      >
                        {contact.email}
                      </a>
                    </dd>
                  </div>
                ) : null}
              </dl>
            ) : (
              <p className="mt-6 text-sm leading-6 text-muted-foreground sm:text-base">
                Contact details will be available soon.
              </p>
            )}

            {socialLinks.length > 0 ? (
              <div className="mt-8 border-t pt-6">
                <p className="text-sm font-medium text-foreground">Follow us</p>
                <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                  {socialLinks.map((item) => (
                    <li key={item.label}>
                      <a
                        href={item.href}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="inline-flex min-h-11 items-center text-sm text-muted-foreground underline decoration-border underline-offset-4 transition-colors duration-200 hover:text-foreground hover:decoration-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        </Reveal>

        <Reveal delay={0.1}>
          <section className="h-full rounded-2xl border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
            <p className="text-sm font-medium tracking-wide text-muted-foreground">Visit us</p>
            <h2 className="mt-3 font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Location
            </h2>

            {hasVisitDetails ? (
              <div className="mt-6 space-y-5">
                {hasAddress ? (
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">Address</p>
                    <p className="whitespace-pre-line text-sm leading-6 text-muted-foreground sm:text-base">
                      {contact.address}
                    </p>
                  </div>
                ) : null}

                {hasMapLink ? (
                  <div>
                    <a
                      href={contact.mapUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex min-h-11 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors duration-200 hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      Get directions
                    </a>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="mt-6 text-sm leading-6 text-muted-foreground sm:text-base">
                Address and directions will be available soon.
              </p>
            )}
          </section>
        </Reveal>
      </div>

      <Reveal delay={0.14}>
        <section className="rounded-2xl border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
          <div className="max-w-2xl space-y-3">
            <p className="text-sm font-medium tracking-wide text-muted-foreground">Hours</p>
            <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Opening hours
            </h2>
            <p className="text-sm leading-6 text-muted-foreground">
              Times shown in <span className="font-medium text-foreground">{contact.timezone}</span>.
            </p>
          </div>

          <ul className="mt-6 divide-y divide-border/70 rounded-xl border bg-background/40">
            {contact.openingHours.map((hour) => (
              <li
                key={hour.dayOfWeek}
                className="flex items-baseline justify-between gap-4 px-4 py-3 sm:px-5"
              >
                <span className="text-sm font-medium text-foreground">{hour.label}</span>
                <span className="text-right text-sm text-muted-foreground">
                  {hour.isClosed ? "Closed" : `${formatTime(hour.openTime)} - ${formatTime(hour.closeTime)}`}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </Reveal>

      <Reveal delay={0.18}>
        <section className="rounded-2xl border bg-card p-6 text-card-foreground shadow-sm sm:p-8">
          <div className="max-w-2xl space-y-3">
            <p className="text-sm font-medium tracking-wide text-muted-foreground">Message</p>
            <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Send us a message
            </h2>
            <p className="text-sm leading-6 text-muted-foreground sm:text-base">
              Have a question or feedback? Send a note and we&apos;ll reply by email.
            </p>
          </div>

          <div className="max-w-2xl">
            <ContactForm />
          </div>
        </section>
      </Reveal>
    </div>
  );
}
