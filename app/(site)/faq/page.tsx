import type { Metadata } from "next";
import { Reveal } from "@/components/site/reveal";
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

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6 sm:py-14 lg:gap-14 lg:px-8 lg:py-20">
      <Reveal className="max-w-3xl space-y-5" y={20}>
        <p className="text-sm font-medium tracking-wide text-muted-foreground">{settings.siteName}</p>
        <div className="space-y-4">
          <h1 className="font-heading text-4xl font-semibold leading-[1.05] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
            Frequently asked questions
          </h1>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
            Quick answers to the questions we hear most often. If you need more help, we&apos;re happy to hear from
            you.
          </p>
        </div>
      </Reveal>

      {faqs.length === 0 ? (
        <section className="rounded-2xl border border-dashed bg-secondary/30 px-6 py-14 text-center sm:px-10">
          <h2 className="font-heading text-2xl font-semibold tracking-tight text-foreground">No answers posted yet</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
            We&apos;re putting together helpful answers. Please check back soon.
          </p>
        </section>
      ) : (
        <Reveal delay={0.04}>
          <section aria-label="Frequently asked questions" className="mx-auto w-full max-w-4xl">
            <ul className="space-y-4">
              {faqs.map((faq) => (
                <li key={faq.id}>
                  <details className="group rounded-2xl border bg-card text-card-foreground shadow-sm">
                    <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-left text-base font-medium text-foreground marker:content-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-6 sm:text-lg [&::-webkit-details-marker]:hidden">
                      <span>{faq.question}</span>
                      <span
                        aria-hidden="true"
                        className="shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-45"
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
                </li>
              ))}
            </ul>
          </section>
        </Reveal>
      )}
    </div>
  );
}
