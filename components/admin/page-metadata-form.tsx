"use client"; // needs useActionState and interactive media pickers

import Image from "next/image";
import { useActionState, useState } from "react";
import { savePageMetadataAction, type PageMetadataFormState } from "@/actions/page-metadata";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { MediaRecord } from "@/models/media";
import type { AdminPageMetadata } from "@/models/page-metadata";
import { PAGE_METADATA_LABELS, type PageMetadataKey } from "@/validations/page-metadata";

type Props = {
  metadata: AdminPageMetadata;
  media: MediaRecord[];
};

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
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

export function PageMetadataForm({ metadata, media }: Props) {
  const [state, formAction, pending] = useActionState<PageMetadataFormState, FormData>(
    savePageMetadataAction,
    null,
  );

  const [defaultShareImageMediaId, setDefaultShareImageMediaId] = useState<number | null>(
    metadata.defaultShareImageMediaId,
  );
  const [pageImageIds, setPageImageIds] = useState<Record<PageMetadataKey, number | null>>(
    () =>
      Object.fromEntries(
        metadata.pages.map((page) => [page.pageKey, page.socialImageMediaId]),
      ) as Record<PageMetadataKey, number | null>,
  );

  const selectedDefaultShare = media.find((item) => item.id === defaultShareImageMediaId) ?? null;

  function setPageImageId(pageKey: PageMetadataKey, id: number | null) {
    setPageImageIds((prev) => ({ ...prev, [pageKey]: id }));
  }

  return (
    <form action={formAction} className="space-y-8">
      <input type="hidden" name="defaultShareImageMediaId" value={defaultShareImageMediaId ?? ""} />

      <section className="space-y-4 rounded-lg border p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Default metadata</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Used when a page does not have its own metadata. Leave blank to fall back to the site name and tagline.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="defaultMetaTitle">Default title</Label>
          <Input
            id="defaultMetaTitle"
            name="defaultMetaTitle"
            defaultValue={metadata.defaultMetaTitle}
            maxLength={120}
            placeholder="CoffeeShop"
            aria-invalid={!!state?.errors?.defaultMetaTitle}
          />
          <FieldError message={state?.errors?.defaultMetaTitle?.[0]} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="defaultMetaDescription">Default description</Label>
          <Textarea
            id="defaultMetaDescription"
            name="defaultMetaDescription"
            defaultValue={metadata.defaultMetaDescription}
            maxLength={320}
            rows={3}
            placeholder="A short description of the coffee shop for search and social sharing."
            aria-invalid={!!state?.errors?.defaultMetaDescription}
          />
          <FieldError message={state?.errors?.defaultMetaDescription?.[0]} />
        </div>

        <div className="space-y-3">
          <div>
            <p className="text-sm font-medium text-foreground">Default share image</p>
            <p className="mt-1 text-sm text-muted-foreground">Optional image used for social sharing when a page has no image.</p>
          </div>
          <SelectedImagePreview label="Default share image" media={selectedDefaultShare} onClear={() => setDefaultShareImageMediaId(null)} />
          <MediaPicker media={media} selectedId={defaultShareImageMediaId} onSelect={(item) => setDefaultShareImageMediaId(item.id)} />
          <FieldError message={state?.errors?.defaultShareImageMediaId?.[0]} />
        </div>
      </section>

      {metadata.pages.map((page) => {
        const selectedImage = media.find((item) => item.id === pageImageIds[page.pageKey]) ?? null;
        const titleError = state?.errors?.[`pages.${metadata.pages.indexOf(page)}.title`]?.[0];
        const descriptionError = state?.errors?.[`pages.${metadata.pages.indexOf(page)}.description`]?.[0];
        const imageError = state?.errors?.[`page_${page.pageKey}_socialImageMediaId`]?.[0];

        return (
          <section key={page.pageKey} className="space-y-4 rounded-lg border p-5">
            <input type="hidden" name={`page_${page.pageKey}_socialImageMediaId`} value={pageImageIds[page.pageKey] ?? ""} />

            <div>
              <h2 className="text-lg font-semibold text-foreground">{PAGE_METADATA_LABELS[page.pageKey]} page</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Leave fields blank to use the default metadata or the page&apos;s own content.
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor={`page_${page.pageKey}_title`}>Title</Label>
              <Input
                id={`page_${page.pageKey}_title`}
                name={`page_${page.pageKey}_title`}
                defaultValue={page.title}
                maxLength={120}
                placeholder={`${PAGE_METADATA_LABELS[page.pageKey]} title`}
                aria-invalid={!!titleError}
              />
              <FieldError message={titleError} />
            </div>

            <div className="space-y-2">
              <Label htmlFor={`page_${page.pageKey}_description`}>Description</Label>
              <Textarea
                id={`page_${page.pageKey}_description`}
                name={`page_${page.pageKey}_description`}
                defaultValue={page.description}
                maxLength={320}
                rows={3}
                placeholder={`${PAGE_METADATA_LABELS[page.pageKey]} description`}
                aria-invalid={!!descriptionError}
              />
              <FieldError message={descriptionError} />
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium text-foreground">Social image</p>
                <p className="mt-1 text-sm text-muted-foreground">Optional image used when this page is shared.</p>
              </div>
              <SelectedImagePreview label="Social image" media={selectedImage} onClear={() => setPageImageId(page.pageKey, null)} />
              <MediaPicker media={media} selectedId={pageImageIds[page.pageKey] ?? null} onSelect={(item) => setPageImageId(page.pageKey, item.id)} />
              <FieldError message={imageError} />
            </div>
          </section>
        );
      })}

      {state?.errors?.form ? (
        <p className="text-sm text-destructive" role="alert">
          {state.errors.form[0]}
        </p>
      ) : null}
      {state?.errors?.pages ? (
        <p className="text-sm text-destructive" role="alert">
          {state.errors.pages[0]}
        </p>
      ) : null}
      {state?.success ? (
        <p className="text-sm text-foreground" role="status">
          {state.success}
        </p>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : "Save metadata"}
      </Button>
    </form>
  );
}
