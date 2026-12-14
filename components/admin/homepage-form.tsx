"use client"; // needs useActionState and interactive media/featured-item controls

import Image from "next/image";
import { useActionState, useState } from "react";
import { saveHomepageContent, type HomepageFormState } from "@/actions/homepage";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { MediaRecord } from "@/models/media";

type HomepageContentValue = {
  heroHeadline: string;
  heroSubheadline: string;
  heroImageMediaId: number | null;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  heroVisible: boolean;
  heroDisplayOrder: number;
  announcementText: string;
  announcementLinkLabel: string;
  announcementLinkHref: string;
  announcementVisible: boolean;
  announcementDisplayOrder: number;
  featuredHeading: string;
  featuredVisible: boolean;
  featuredDisplayOrder: number;
  introHeading: string;
  introBody: string;
  introImageMediaId: number | null;
  introVisible: boolean;
  introDisplayOrder: number;
  featuredItems: Array<{ menuItemId: number; displayOrder: number }>;
};

type EligibleItem = {
  id: number;
  name: string;
  shortDescription: string;
  price: unknown;
  currency: string;
  isAvailable: boolean;
  category: { name: string };
  imageMedia: { id: number; storedFilename: string; altText: string } | null;
};

type Props = {
  content: HomepageContentValue;
  media: MediaRecord[];
  eligibleItems: EligibleItem[];
};

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

function formatPrice(value: unknown, currency: string): string {
  const amount =
    typeof value === "object" && value !== null && "toString" in value
      ? Number((value as { toString(): string }).toString())
      : Number(value);
  if (!Number.isFinite(amount)) return `${currency} 0.00`;
  return `${currency} ${amount.toFixed(2)}`;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}

function SectionHeader({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h2 className="text-lg font-semibold text-foreground">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

function SelectedImagePreview({
  label,
  media,
  onClear,
}: {
  label: string;
  media: MediaRecord | null;
  onClear: () => void;
}) {
  if (!media) {
    return <p className="text-sm text-muted-foreground">No {label.toLowerCase()} selected.</p>;
  }

  return (
    <div className="flex items-center gap-3 rounded-md border p-3">
      <Image
        src={mediaPath(media.storedFilename)}
        alt={media.altText || `${label} preview`}
        width={56}
        height={56}
        className="h-14 w-14 rounded object-cover"
        unoptimized
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-foreground">{media.originalFilename}</p>
        <p className="text-xs text-muted-foreground">{label} selected</p>
      </div>
      <Button type="button" variant="ghost" size="sm" onClick={onClear}>
        Clear
      </Button>
    </div>
  );
}

export function HomepageForm({ content, media, eligibleItems }: Props) {
  const [state, formAction, pending] = useActionState<HomepageFormState, FormData>(
    saveHomepageContent,
    null,
  );

  const [heroImageMediaId, setHeroImageMediaId] = useState<number | null>(content.heroImageMediaId);
  const [introImageMediaId, setIntroImageMediaId] = useState<number | null>(content.introImageMediaId);
  const [selectedFeaturedIds, setSelectedFeaturedIds] = useState<number[]>(
    content.featuredItems.map((item) => item.menuItemId),
  );

  const [heroHeadline, setHeroHeadline] = useState(content.heroHeadline);
  const [heroSubheadline, setHeroSubheadline] = useState(content.heroSubheadline);
  const [primaryCtaLabel, setPrimaryCtaLabel] = useState(content.primaryCtaLabel);
  const [primaryCtaHref, setPrimaryCtaHref] = useState(content.primaryCtaHref);
  const [heroVisible, setHeroVisible] = useState(content.heroVisible);
  const [announcementVisible, setAnnouncementVisible] = useState(content.announcementVisible);
  const [featuredVisible, setFeaturedVisible] = useState(content.featuredVisible);
  const [introVisible, setIntroVisible] = useState(content.introVisible);

  const selectedHeroImage = media.find((item) => item.id === heroImageMediaId) ?? null;
  const selectedIntroImage = media.find((item) => item.id === introImageMediaId) ?? null;

  const eligibleById = new Map(eligibleItems.map((item) => [item.id, item]));
  const missingSelectedIds = selectedFeaturedIds.filter((id) => !eligibleById.has(id));

  function toggleFeatured(id: number) {
    setSelectedFeaturedIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    );
  }

  function moveFeatured(id: number, direction: "up" | "down") {
    setSelectedFeaturedIds((current) => {
      const index = current.indexOf(id);
      if (index === -1) return current;
      const nextIndex = direction === "up" ? index - 1 : index + 1;
      if (nextIndex < 0 || nextIndex >= current.length) return current;
      const copy = [...current];
      const [moved] = copy.splice(index, 1);
      copy.splice(nextIndex, 0, moved);
      return copy;
    });
  }

  return (
    <form action={formAction} className="space-y-8">
      <input type="hidden" name="heroImageMediaId" value={heroImageMediaId ?? ""} />
      <input type="hidden" name="introImageMediaId" value={introImageMediaId ?? ""} />
      {selectedFeaturedIds.map((id) => (
        <input key={id} type="hidden" name="featuredMenuItemIds" value={id} />
      ))}

      {state?.errors?.form ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {state.errors.form[0]}
        </p>
      ) : null}

      <section className="space-y-4 rounded-lg border p-5">
        <SectionHeader
          title="Hero"
          description="Main headline and call-to-action shown at the top of the homepage."
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="heroVisible" checked={heroVisible} onChange={(e) => setHeroVisible(e.target.checked)} />
            Show hero section
          </label>
          <div className="space-y-2">
            <Label htmlFor="heroDisplayOrder">Hero display order</Label>
            <Input id="heroDisplayOrder" name="heroDisplayOrder" type="number" min={0} max={99} defaultValue={content.heroDisplayOrder} />
            <FieldError message={state?.errors?.heroDisplayOrder?.[0]} />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="heroHeadline">Headline</Label>
          <Input id="heroHeadline" name="heroHeadline" value={heroHeadline} onChange={(e) => setHeroHeadline(e.target.value)} required maxLength={120} aria-invalid={!!state?.errors?.heroHeadline} />
          <FieldError message={state?.errors?.heroHeadline?.[0]} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="heroSubheadline">Supporting text</Label>
          <Textarea id="heroSubheadline" name="heroSubheadline" value={heroSubheadline} onChange={(e) => setHeroSubheadline(e.target.value)} required maxLength={280} rows={3} aria-invalid={!!state?.errors?.heroSubheadline} />
          <FieldError message={state?.errors?.heroSubheadline?.[0]} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="primaryCtaLabel">Primary button label</Label>
            <Input id="primaryCtaLabel" name="primaryCtaLabel" value={primaryCtaLabel} onChange={(e) => setPrimaryCtaLabel(e.target.value)} required maxLength={60} aria-invalid={!!state?.errors?.primaryCtaLabel} />
            <FieldError message={state?.errors?.primaryCtaLabel?.[0]} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="primaryCtaHref">Primary button link</Label>
            <Input id="primaryCtaHref" name="primaryCtaHref" value={primaryCtaHref} onChange={(e) => setPrimaryCtaHref(e.target.value)} required maxLength={300} placeholder="/menu or https://..." aria-invalid={!!state?.errors?.primaryCtaHref} />
            <FieldError message={state?.errors?.primaryCtaHref?.[0]} />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="secondaryCtaLabel">Secondary button label (optional)</Label>
            <Input id="secondaryCtaLabel" name="secondaryCtaLabel" defaultValue={content.secondaryCtaLabel} maxLength={60} aria-invalid={!!state?.errors?.secondaryCtaLabel} />
            <FieldError message={state?.errors?.secondaryCtaLabel?.[0]} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="secondaryCtaHref">Secondary button link (optional)</Label>
            <Input id="secondaryCtaHref" name="secondaryCtaHref" defaultValue={content.secondaryCtaHref} maxLength={300} placeholder="/contact or https://..." aria-invalid={!!state?.errors?.secondaryCtaHref} />
            <FieldError message={state?.errors?.secondaryCtaHref?.[0]} />
          </div>
        </div>

        <div className="space-y-3">
          <Label>Hero image</Label>
          <SelectedImagePreview label="Hero image" media={selectedHeroImage} onClear={() => setHeroImageMediaId(null)} />
          <MediaPicker media={media} selectedId={heroImageMediaId} onSelect={(item) => setHeroImageMediaId(item.id)} />
          <FieldError message={state?.errors?.heroImageMediaId?.[0]} />
        </div>
      </section>

      <section className="space-y-4 rounded-lg border p-5">
        <SectionHeader title="Announcement" description="Optional short banner for promotions or notices." />

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="announcementVisible" checked={announcementVisible} onChange={(e) => setAnnouncementVisible(e.target.checked)} />
            Show announcement section
          </label>
          <div className="space-y-2">
            <Label htmlFor="announcementDisplayOrder">Announcement display order</Label>
            <Input id="announcementDisplayOrder" name="announcementDisplayOrder" type="number" min={0} max={99} defaultValue={content.announcementDisplayOrder} />
            <FieldError message={state?.errors?.announcementDisplayOrder?.[0]} />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="announcementText">Announcement text</Label>
          <Textarea id="announcementText" name="announcementText" defaultValue={content.announcementText} maxLength={200} rows={2} aria-invalid={!!state?.errors?.announcementText} />
          <FieldError message={state?.errors?.announcementText?.[0]} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="announcementLinkLabel">Announcement link label (optional)</Label>
            <Input id="announcementLinkLabel" name="announcementLinkLabel" defaultValue={content.announcementLinkLabel} maxLength={60} aria-invalid={!!state?.errors?.announcementLinkLabel} />
            <FieldError message={state?.errors?.announcementLinkLabel?.[0]} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="announcementLinkHref">Announcement link (optional)</Label>
            <Input id="announcementLinkHref" name="announcementLinkHref" defaultValue={content.announcementLinkHref} maxLength={300} placeholder="/menu or https://..." aria-invalid={!!state?.errors?.announcementLinkHref} />
            <FieldError message={state?.errors?.announcementLinkHref?.[0]} />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border p-5">
        <SectionHeader title="Featured menu items" description="Choose eligible menu items to highlight on the homepage. Only visible, non-archived items in active categories are available." />

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="featuredVisible" checked={featuredVisible} onChange={(e) => setFeaturedVisible(e.target.checked)} />
            Show featured items section
          </label>
          <div className="space-y-2">
            <Label htmlFor="featuredDisplayOrder">Featured section display order</Label>
            <Input id="featuredDisplayOrder" name="featuredDisplayOrder" type="number" min={0} max={99} defaultValue={content.featuredDisplayOrder} />
            <FieldError message={state?.errors?.featuredDisplayOrder?.[0]} />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="featuredHeading">Featured section heading</Label>
          <Input id="featuredHeading" name="featuredHeading" defaultValue={content.featuredHeading} maxLength={120} aria-invalid={!!state?.errors?.featuredHeading} />
          <FieldError message={state?.errors?.featuredHeading?.[0]} />
        </div>

        <FieldError message={state?.errors?.featuredMenuItemIds?.[0]} />

        {missingSelectedIds.length > 0 ? (
          <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
            Some previously selected items are no longer eligible and won&apos;t appear publicly. Uncheck or replace them before saving.
          </p>
        ) : null}

        <div className="space-y-3">
          {eligibleItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">No eligible menu items available yet. Create visible items in active categories first.</p>
          ) : (
            eligibleItems.map((item) => {
              const selectedIndex = selectedFeaturedIds.indexOf(item.id);
              const selected = selectedIndex !== -1;
              return (
                <div key={item.id} className="flex items-start justify-between gap-3 rounded-md border p-3">
                  <label className="flex min-w-0 flex-1 items-start gap-3">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleFeatured(item.id)}
                      className="mt-1"
                      aria-label={`Feature ${item.name}`}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">
                        {item.name} <span className="font-normal text-muted-foreground">({item.category.name})</span>
                      </p>
                      <p className="truncate text-xs text-muted-foreground">{item.shortDescription}</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatPrice(item.price, item.currency)}
                        {!item.isAvailable ? " · Unavailable" : ""}
                      </p>
                    </div>
                  </label>
                  {selected ? (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-muted-foreground">#{selectedIndex + 1}</span>
                      <Button type="button" variant="outline" size="sm" onClick={() => moveFeatured(item.id, "up")} disabled={selectedIndex === 0}>Up</Button>
                      <Button type="button" variant="outline" size="sm" onClick={() => moveFeatured(item.id, "down")} disabled={selectedIndex === selectedFeaturedIds.length - 1}>Down</Button>
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </section>

      <section className="space-y-4 rounded-lg border p-5">
        <SectionHeader title="Intro / teaser" description="Short shop introduction shown on the homepage." />

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" name="introVisible" checked={introVisible} onChange={(e) => setIntroVisible(e.target.checked)} />
            Show intro section
          </label>
          <div className="space-y-2">
            <Label htmlFor="introDisplayOrder">Intro display order</Label>
            <Input id="introDisplayOrder" name="introDisplayOrder" type="number" min={0} max={99} defaultValue={content.introDisplayOrder} />
            <FieldError message={state?.errors?.introDisplayOrder?.[0]} />
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="introHeading">Intro heading</Label>
          <Input id="introHeading" name="introHeading" defaultValue={content.introHeading} maxLength={120} aria-invalid={!!state?.errors?.introHeading} />
          <FieldError message={state?.errors?.introHeading?.[0]} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="introBody">Intro text</Label>
          <Textarea id="introBody" name="introBody" defaultValue={content.introBody} maxLength={1200} rows={4} aria-invalid={!!state?.errors?.introBody} />
          <FieldError message={state?.errors?.introBody?.[0]} />
        </div>

        <div className="space-y-3">
          <Label>Intro image</Label>
          <SelectedImagePreview label="Intro image" media={selectedIntroImage} onClear={() => setIntroImageMediaId(null)} />
          <MediaPicker media={media} selectedId={introImageMediaId} onSelect={(item) => setIntroImageMediaId(item.id)} />
          <FieldError message={state?.errors?.introImageMediaId?.[0]} />
        </div>
      </section>

      <section className="space-y-3 rounded-lg border bg-muted/20 p-5">
        <h2 className="text-lg font-semibold text-foreground">Current public preview (summary)</h2>
        <p className="text-sm text-muted-foreground">This is a quick indication of what the public homepage will show after save.</p>
        <div className="space-y-2 text-sm">
          <p><span className="font-medium">Hero:</span> {heroVisible ? "Visible" : "Hidden"} — {heroHeadline || "(no headline)"} / CTA “{primaryCtaLabel || "…"}” → {primaryCtaHref || "…"}</p>
          <p><span className="font-medium">Announcement:</span> {announcementVisible ? "Visible" : "Hidden"}</p>
          <p><span className="font-medium">Featured items:</span> {featuredVisible ? "Visible" : "Hidden"} — {selectedFeaturedIds.length} selected</p>
          <p><span className="font-medium">Intro:</span> {introVisible ? "Visible" : "Hidden"}</p>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>{pending ? "Saving..." : "Save homepage"}</Button>
        <p className="text-sm text-muted-foreground">Changes are saved to the live public homepage after revalidation.</p>
      </div>
    </form>
  );
}
