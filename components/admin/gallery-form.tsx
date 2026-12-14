"use client"; // needs useActionState and interactive media picker

import Image from "next/image";
import { useActionState, useState } from "react";
import { saveGalleryEntry, type GalleryEntryFormState } from "@/actions/gallery";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { GalleryEntryRecord } from "@/models/gallery";
import type { MediaRecord } from "@/models/media";

type Props = {
  entry?: GalleryEntryRecord;
  media: MediaRecord[];
};

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}

export function GalleryForm({ entry, media }: Props) {
  const [state, formAction, pending] = useActionState<GalleryEntryFormState, FormData>(
    saveGalleryEntry,
    null,
  );
  const [imageMediaId, setImageMediaId] = useState<number | null>(entry?.imageMediaId ?? null);
  const selectedImage = media.find((item) => item.id === imageMediaId) ?? null;

  return (
    <form action={formAction} className="space-y-6">
      {entry ? <input type="hidden" name="id" value={entry.id} /> : null}
      <input type="hidden" name="imageMediaId" value={imageMediaId ?? ""} />

      <div className="space-y-3 rounded-lg border p-4">
        <div>
          <p className="text-sm font-medium text-foreground">Gallery image</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Required. Choose an image from the Media Library.
          </p>
        </div>

        {selectedImage ? (
          <div className="flex items-center gap-3 rounded-md border p-3">
            <Image
              src={mediaPath(selectedImage.storedFilename)}
              alt={selectedImage.altText || "Selected gallery image preview"}
              width={72}
              height={72}
              className="h-18 w-18 rounded object-cover"
              unoptimized
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-foreground">{selectedImage.originalFilename}</p>
              <p className="text-xs text-muted-foreground">Selected image</p>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={() => setImageMediaId(null)}>
              Clear
            </Button>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">No image selected.</p>
        )}

        <MediaPicker media={media} selectedId={imageMediaId} onSelect={(item) => setImageMediaId(item.id)} />
        <FieldError message={state?.errors?.imageMediaId?.[0]} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="altText">Alt text</Label>
        <Input
          id="altText"
          name="altText"
          defaultValue={entry?.altText ?? ""}
          required
          maxLength={160}
          placeholder="Describe the image for people using screen readers"
          aria-invalid={!!state?.errors?.altText}
        />
        <FieldError message={state?.errors?.altText?.[0]} />
        <p className="text-xs text-muted-foreground">Required. Describe what is in the photo.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="caption">Caption</Label>
        <Input
          id="caption"
          name="caption"
          defaultValue={entry?.caption ?? ""}
          maxLength={160}
          placeholder="Optional short caption"
          aria-invalid={!!state?.errors?.caption}
        />
        <FieldError message={state?.errors?.caption?.[0]} />
        <p className="text-xs text-muted-foreground">Optional. Shown with the image on the public gallery later.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="displayOrder">Display order</Label>
          <Input
            id="displayOrder"
            name="displayOrder"
            type="number"
            min={0}
            max={9999}
            defaultValue={entry?.displayOrder ?? 0}
            aria-invalid={!!state?.errors?.displayOrder}
          />
          <FieldError message={state?.errors?.displayOrder?.[0]} />
          <p className="text-xs text-muted-foreground">Lower numbers appear first.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="isVisible">Visibility</Label>
          <div className="flex items-center gap-3 rounded-md border px-3 py-2">
            <input
              id="isVisible"
              name="isVisible"
              type="checkbox"
              defaultChecked={entry?.isVisible ?? true}
              className="h-4 w-4"
            />
            <span className="text-sm text-foreground">Visible on the public gallery</span>
          </div>
          <FieldError message={state?.errors?.isVisible?.[0]} />
        </div>
      </div>

      {state?.errors?.form ? (
        <p className="text-sm text-destructive" role="alert">
          {state.errors.form[0]}
        </p>
      ) : null}
      {state?.success ? (
        <p className="text-sm text-foreground" role="status">
          {state.success}
        </p>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : entry ? "Save gallery entry" : "Add gallery entry"}
      </Button>
    </form>
  );
}
