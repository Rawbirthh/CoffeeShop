import type { Metadata } from "next";
import { hoverCardClass } from "@/components/site/card-styles";
import { CtaLink } from "@/components/site/cta-link";
import { HoverLift } from "@/components/site/hover-lift";
import { getEnabledPublicNavItems } from "@/components/site/public-nav";
import { Reveal } from "@/components/site/reveal";
import { Stagger, StaggerItem } from "@/components/site/stagger";
import { getPublicFaqEntries } from "@/models/faq";
import { getPublicPageMetadataByKey } from "@/models/page-metadata";
import { getPublicSiteSettings } from "@/models/site-settings";
import { buildPageMetadata } from "@/lib/site-metadata";

export async function generateMetadata(): Promise<Metadata> {
  const [settings, pageMeta] = await Promise.all([
    getPublicSiteSettings(),
    getPublicPageMetadataByKey("faq"),
  ]);

  return buildPageMetadata({
    page: pageMeta,
    defaultMeta: {
      title: settings.defaultMetaTitle,
      description: settings.defaultMetaDescription,
      socialImage: settings.defaultShareImage,
    },
    fallback: {
      title: "FAQ",
      description: `Answers to common questions about ${settings.siteName}.`,
    },
    siteName: settings.siteName,
    path: "/faq",
  });
}

export default async function FaqPage() {
  const [settings, faqs] = await Promise.all([getPublicSiteSettings(), getPublicFaqEntries()]);
  const contactLink = getEnabledPublicNavItems().find((item) => item.href === "/contact");

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:gap-16 lg:px-8 lg:py-20">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14">
        <Reveal className="lg:sticky lg:top-28 lg:self-start">
          <div className="max-w-xl space-y-5">
            <h1 className="font-heading text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
              Frequently asked questions
            </h1>
            {settings.tagline ? (
              <p className="max-w-md text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                {settings.tagline}
              </p>
            ) : null}
            {contactLink ? <CtaLink href={contactLink.href} label={contactLink.label} /> : null}
          </div>
        </Reveal>

        {faqs.length === 0 ? (
          <section className={`flex min-h-56 flex-col justify-center px-6 py-14 text-center ${hoverCardClass}`}>
            <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">
              No answers posted yet
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
              We&apos;re putting together helpful answers. Please check back soon.
            </p>
          </section>
        ) : (
          <Stagger className="mx-auto w-full max-w-4xl space-y-4" step={0.1} trigger="inView">
            {faqs.map((faq) => (
              <StaggerItem key={faq.id}>
                <HoverLift lift={4}>
                  <details className={`group ${hoverCardClass}`}>
                    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-base font-medium text-foreground marker:content-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-6 sm:text-lg [&::-webkit-details-marker]:hidden">
                      <span>{faq.question}</span>
                      <span
                        aria-hidden="true"
                        className="shrink-0 text-muted-foreground transition-transform duration-300 group-open:rotate-45 motion-reduce:transition-none motion-reduce:transform-none"
                      >
                        +
                      </span>
                    </summary>
                    <div className="border-t px-5 py-4 sm:px-6">
                      <p className="whitespace-pre-line text-sm leading-7 text-muted-foreground sm:text-base">
                        {faq.answer}
                      </p>
                    </div>
                  </details>
                </HoverLift>
              </StaggerItem>
            ))}
          </Stagger>
        )}
      </div>
    </div>
  );
}
