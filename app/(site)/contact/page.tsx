import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import { hoverCardClass } from "@/components/site/card-styles";
import { ContactForm } from "@/components/site/contact-form";
import { HoverLift } from "@/components/site/hover-lift";
import { Reveal } from "@/components/site/reveal";
import { Stagger, StaggerItem } from "@/components/site/stagger";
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

const linkClass =
  "group/link inline-flex min-h-11 items-center gap-2 text-sm leading-6 text-muted-foreground underline decoration-border underline-offset-4 transition-transform duration-300 hover:text-foreground hover:decoration-primary active:translate-y-px focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:active:transform-none sm:text-base";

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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:gap-16 lg:px-8 lg:py-20">
      <Reveal className="max-w-3xl space-y-5">
        <h1 className="font-heading text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
          Contact &amp; location
        </h1>
        {settings.tagline ? (
          <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            {settings.tagline}
          </p>
        ) : null}
      </Reveal>

      {contact.temporaryNotice ? (
        <Reveal delay={0.04}>
          <section
            aria-label="Temporary notice"
            className="rounded-2xl border border-primary/30 bg-secondary/40 px-6 py-5 sm:px-8"
          >
            <p className="font-heading text-lg font-semibold text-foreground">Notice</p>
            <p className="mt-2 text-sm leading-6 text-muted-foreground sm:text-base">{contact.temporaryNotice}</p>
          </section>
        </Reveal>
      ) : null}

      <Stagger className="grid gap-5 lg:grid-cols-2" step={0.14} trigger="inView">
        <StaggerItem>
          <HoverLift className="group h-full">
            <section className={`flex h-full flex-col p-6 sm:p-8 ${hoverCardClass}`}>
              <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Contact details
              </h2>

              {hasContactDetails ? (
                <dl className="mt-6 space-y-5">
                  {contact.phone.trim() !== "" ? (
                    <div className="space-y-1">
                      <dt className="text-xs text-muted-foreground">Phone</dt>
                      <dd>
                        <a href={telHref(contact.phone)} className={linkClass}>
                          {contact.phone}
                          <ArrowRight
                            aria-hidden="true"
                            className="h-3.5 w-3.5 -translate-x-1 transition-transform duration-300 group-hover:translate-x-0 motion-reduce:transition-none motion-reduce:transform-none"
                          />
                        </a>
                      </dd>
                    </div>
                  ) : null}
                  {contact.email.trim() !== "" ? (
                    <div className="space-y-1">
                      <dt className="text-xs text-muted-foreground">Email</dt>
                      <dd>
                        <a href={`mailto:${contact.email}`} className={linkClass}>
                          {contact.email}
                          <ArrowRight
                            aria-hidden="true"
                            className="h-3.5 w-3.5 -translate-x-1 transition-transform duration-300 group-hover:translate-x-0 motion-reduce:transition-none motion-reduce:transform-none"
                          />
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
                <div className="mt-auto border-t pt-6">
                  <ul className="flex flex-wrap gap-x-5 gap-y-2">
                    {socialLinks.map((item) => (
                      <li key={item.label}>
                        <a href={item.href} target="_blank" rel="noreferrer noopener" className={linkClass}>
                          {item.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          </HoverLift>
        </StaggerItem>

        <StaggerItem>
          <HoverLift className="group h-full">
            <section className={`flex h-full flex-col p-6 sm:p-8 ${hoverCardClass}`}>
              <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
                Location
              </h2>
              {hasVisitDetails ? (
                <div className="mt-6 space-y-5">
                  {hasAddress ? (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Address</p>
                      <p className="whitespace-pre-line text-sm leading-6 text-muted-foreground sm:text-base">
                        {contact.address}
                      </p>
                    </div>
                  ) : null}
                  {hasMapLink ? (
                    <a
                      href={contact.mapUrl}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="group/directions inline-flex min-h-11 w-fit items-center justify-center gap-2 rounded-md border border-border bg-background px-4 py-2 text-sm font-medium text-foreground transition-transform duration-300 hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none motion-reduce:hover:transform-none"
                    >
                      Get directions
                      <ArrowRight
                        aria-hidden="true"
                        className="h-4 w-4 transition-transform duration-300 group-hover/directions:translate-x-1 motion-reduce:transition-none motion-reduce:transform-none"
                      />
                    </a>
                  ) : null}
                </div>
              ) : (
                <p className="mt-6 text-sm leading-6 text-muted-foreground sm:text-base">
                  Address and directions will be available soon.
                </p>
              )}
            </section>
          </HoverLift>
        </StaggerItem>
      </Stagger>

      <Reveal delay={0.14}>
        <section className={`p-6 sm:p-8 ${hoverCardClass}`}>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Opening hours
            </h2>
            <p className="text-sm text-muted-foreground">
              Times shown in <span>{contact.timezone}</span>.
            </p>
          </div>
          <ul className="mt-6 divide-y divide-border/70 rounded-xl border bg-background/40">
            {contact.openingHours.map((hour) => (
              <li
                key={hour.dayOfWeek}
                className="flex items-baseline justify-between gap-4 px-4 py-3 transition-colors duration-300 hover:bg-secondary/50 sm:px-5"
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
        <section className={`p-6 sm:p-8 ${hoverCardClass}`}>
          <div className="max-w-2xl space-y-3">
            <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Send us a message
            </h2>
          </div>
          <div className="mt-6 max-w-2xl">
            <ContactForm />
          </div>
        </section>
      </Reveal>
    </div>
  );
}
