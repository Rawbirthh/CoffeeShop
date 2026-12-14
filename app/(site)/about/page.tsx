import type { Metadata } from "next";
import Image from "next/image";
import { getPublicAboutContent } from "@/models/about";
import { getPublicSiteSettings } from "@/models/site-settings";

export const metadata: Metadata = {
  title: "About",
  description: "Learn more about our coffee shop story.",
};

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

export default async function AboutPage() {
  const [content, settings] = await Promise.all([getPublicAboutContent(), getPublicSiteSettings()]);

  const title = content.title || `About ${settings.siteName}`;
  const intro = content.intro || settings.tagline || "Our story is brewing. Check back soon.";
  const hasMission = content.missionTitle.trim() !== "" || content.missionBody.trim() !== "";
  const hasValues = content.valuesTitle.trim() !== "" || content.valuesBody.trim() !== "";

  return (
    <div className="mx-auto max-w-5xl space-y-12 px-6 py-16">
      <section className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,360px)] lg:items-start">
        <div className="space-y-4">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">
            {settings.siteName}
          </p>
          <h1 className="text-4xl font-semibold tracking-tight text-foreground">{title}</h1>
          <p className="max-w-3xl whitespace-pre-line text-lg leading-8 text-muted-foreground">{intro}</p>
        </div>

        {content.heroImage ? (
          <div className="overflow-hidden rounded-2xl border bg-muted/20">
            <Image
              src={mediaPath(content.heroImage.storedFilename)}
              alt={content.heroImage.altText || `${title} image`}
              width={1200}
              height={900}
              className="h-full w-full object-cover"
              priority
              unoptimized
            />
          </div>
        ) : null}
      </section>

      {content.sections.length > 0 ? (
        <section className="space-y-8">
          <div className="space-y-2">
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">Our story</p>
            <h2 className="text-3xl font-semibold tracking-tight text-foreground">The story behind the cup</h2>
          </div>

          <div className="space-y-8">
            {content.sections.map((section, index) => (
              <article
                key={`${section.displayOrder}-${section.heading}-${index}`}
                className="grid gap-6 rounded-lg border p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,320px)] lg:items-start"
              >
                <div className="space-y-3">
                  <h3 className="text-2xl font-semibold tracking-tight text-foreground">{section.heading}</h3>
                  <p className="whitespace-pre-line leading-7 text-muted-foreground">{section.body}</p>
                </div>

                {section.imageMedia ? (
                  <div className="overflow-hidden rounded-lg border bg-muted/20">
                    <Image
                      src={mediaPath(section.imageMedia.storedFilename)}
                      alt={section.imageMedia.altText || section.heading}
                      width={900}
                      height={900}
                      className="h-full w-full object-cover"
                      unoptimized
                    />
                  </div>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {hasMission || hasValues ? (
        <section className="grid gap-6 md:grid-cols-2">
          {hasMission ? (
            <div className="space-y-3 rounded-lg border p-6">
              <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">Mission</p>
              {content.missionTitle ? (
                <h2 className="text-2xl font-semibold tracking-tight text-foreground">{content.missionTitle}</h2>
              ) : null}
              {content.missionBody ? (
                <p className="whitespace-pre-line leading-7 text-muted-foreground">{content.missionBody}</p>
              ) : null}
            </div>
          ) : null}

          {hasValues ? (
            <div className="space-y-3 rounded-lg border p-6">
              <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">Values</p>
              {content.valuesTitle ? (
                <h2 className="text-2xl font-semibold tracking-tight text-foreground">{content.valuesTitle}</h2>
              ) : null}
              {content.valuesBody ? (
                <p className="whitespace-pre-line leading-7 text-muted-foreground">{content.valuesBody}</p>
              ) : null}
            </div>
          ) : null}
        </section>
      ) : null}
    </div>
  );
}