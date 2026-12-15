"use client"; // needs useActionState and interactive media picker

import Image from "next/image";
import { useActionState, useState } from "react";
import { saveAnnouncement, type AnnouncementFormState } from "@/actions/announcement";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { MediaRecord } from "@/models/media";
import type { AnnouncementRecord } from "@/models/announcement";

type Props = {
  announcement?: AnnouncementRecord;
  media: MediaRecord[];
};

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}

export function AnnouncementForm({ announcement, media }: Props) {
  const [state, formAction, pending] = useActionState<AnnouncementFormState, FormData>(
    saveAnnouncement,
    null,
  );
  const [imageMediaId, setImageMediaId] = useState<number | null>(announcement?.imageMediaId ?? null);
  const selectedImage = media.find((item) => item.id === imageMediaId) ?? null;

  return (
    <form action={formAction} className="space-y-6">
      {announcement ? <input type="hidden" name="id" value={announcement.id} /> : null}
      <input type="hidden" name="imageMediaId" value={imageMediaId ?? ""} />

      <div className="space-y-2">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          name="title"
          defaultValue={announcement?.title ?? ""}
          required
          maxLength={120}
          placeholder="e.g. Live music this Friday"
          aria-invalid={!!state?.errors?.title}
        />
        <FieldError message={state?.errors?.title?.[0]} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea
          id="description"
          name="description"
          defaultValue={announcement?.description ?? ""}
          required
          maxLength={800}
          rows={4}
          placeholder="Short details about the announcement, event, or promotion."
          aria-invalid={!!state?.errors?.description}
        />
        <FieldError message={state?.errors?.description?.[0]} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="eventDateText">Date/time text (optional)</Label>
        <Input
          id="eventDateText"
          name="eventDateText"
          defaultValue={announcement?.eventDateText ?? ""}
          maxLength={80}
          placeholder="e.g. Saturday, May 10 · 10:00 AM"
          aria-invalid={!!state?.errors?.eventDateText}
        />
        <FieldError message={state?.errors?.eventDateText?.[0]} />
        <p className="text-xs text-muted-foreground">Plain display text. Leave empty if not needed.</p>
      </div>

      <div className="space-y-3 rounded-lg border p-4">
        <div>
          <p className="text-sm font-medium text-foreground">Image (optional)</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose an optional image from the Media Library.
          </p>
        </div>

        {selectedImage ? (
          <div className="flex items-center gap-3 rounded-md border p-3">
            <Image
              src={mediaPath(selectedImage.storedFilename)}
              alt={selectedImage.altText || "Selected announcement image preview"}
              width={96}
              height={72}
              className="h-18 w-24 rounded object-cover"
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

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="ctaLabel">Button label (optional)</Label>
          <Input
            id="ctaLabel"
            name="ctaLabel"
            defaultValue={announcement?.ctaLabel ?? ""}
            maxLength={60}
            placeholder="e.g. Learn more"
            aria-invalid={!!state?.errors?.ctaLabel}
          />
          <FieldError message={state?.errors?.ctaLabel?.[0]} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="ctaHref">Button link (optional)</Label>
          <Input
            id="ctaHref"
            name="ctaHref"
            defaultValue={announcement?.ctaHref ?? ""}
            maxLength={300}
            placeholder="/menu or https://..."
            aria-invalid={!!state?.errors?.ctaHref}
          />
          <FieldError message={state?.errors?.ctaHref?.[0]} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Button label and link must both be filled, or both left empty. Links can be a site path (/menu) or a full https:// URL.
      </p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="displayOrder">Display order</Label>
          <Input
            id="displayOrder"
            name="displayOrder"
            type="number"
            min={0}
            max={9999}
            defaultValue={announcement?.displayOrder ?? 0}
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
              defaultChecked={announcement?.isVisible ?? true}
              className="h-4 w-4"
            />
            <span className="text-sm text-foreground">Visible on the public homepage</span>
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
        {pending ? "Saving..." : announcement ? "Save announcement" : "Add announcement"}
      </Button>
    </form>
  );
}
