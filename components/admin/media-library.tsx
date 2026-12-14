"use client"; // needs useActionState and small per-row UI state

import Image from "next/image";
import { useActionState, useState } from "react";
import {
  removeMedia,
  replaceMedia,
  saveMediaAlt,
  type MediaFormState,
} from "@/actions/media";
import { MediaUploadForm } from "@/components/admin/media-upload-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MediaRecord } from "@/models/media";

function mediaPublicPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(date: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(date));
}

function AltTextForm({ item }: { item: MediaRecord }) {
  const [state, formAction, pending] = useActionState<MediaFormState, FormData>(saveMediaAlt, null);

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="id" value={item.id} />
      <Label htmlFor={`alt-${item.id}`}>Alt text</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={`alt-${item.id}`}
          name="altText"
          defaultValue={item.altText}
          maxLength={160}
          placeholder="Describe the image"
          aria-invalid={!!state?.errors?.altText}
        />
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? "Saving..." : "Save alt text"}
        </Button>
      </div>
      {state?.errors?.altText && <p className="text-sm text-destructive">{state.errors.altText[0]}</p>}
      {state?.errors?.form && <p role="alert" className="text-sm text-destructive">{state.errors.form[0]}</p>}
      {state?.success && <p role="status" className="text-sm text-foreground">{state.success}</p>}
    </form>
  );
}

function ReplaceForm({ item }: { item: MediaRecord }) {
  const [state, formAction, pending] = useActionState<MediaFormState, FormData>(replaceMedia, null);

  return (
    <form action={formAction} className="space-y-2">
      <input type="hidden" name="id" value={item.id} />
      <Label htmlFor={`replace-${item.id}`}>Replace file</Label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={`replace-${item.id}`}
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          aria-invalid={!!state?.errors?.file}
        />
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? "Replacing..." : "Replace"}
        </Button>
      </div>
      {state?.errors?.file && <p className="text-sm text-destructive">{state.errors.file[0]}</p>}
      {state?.errors?.form && <p role="alert" className="text-sm text-destructive">{state.errors.form[0]}</p>}
      {state?.success && <p role="status" className="text-sm text-foreground">{state.success}</p>}
    </form>
  );
}

function DeleteForm({ item }: { item: MediaRecord }) {
  const [state, formAction, pending] = useActionState<MediaFormState, FormData>(removeMedia, null);
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="space-y-2">
      {confirming ? (
        <form action={formAction} className="flex flex-wrap items-center gap-2">
          <input type="hidden" name="id" value={item.id} />
          <p className="text-sm text-muted-foreground">Delete this image?</p>
          <Button type="submit" variant="destructive" disabled={pending}>
            {pending ? "Deleting..." : "Confirm delete"}
          </Button>
          <Button type="button" variant="outline" disabled={pending} onClick={() => setConfirming(false)}>
            Cancel
          </Button>
        </form>
      ) : (
        <Button type="button" variant="outline" onClick={() => setConfirming(true)}>
          Delete image
        </Button>
      )}
      {state?.errors?.form && <p role="alert" className="text-sm text-destructive">{state.errors.form[0]}</p>}
    </div>
  );
}

function MediaCard({ item }: { item: MediaRecord }) {
  const src = mediaPublicPath(item.storedFilename);

  return (
    <article className="rounded-lg border bg-card p-4">
      <div className="grid gap-4 md:grid-cols-[180px_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-md border bg-muted">
          <Image
            src={src}
            alt={item.altText || "Uploaded image preview"}
            width={360}
            height={240}
            className="h-40 w-full object-cover"
            unoptimized
          />
        </div>

        <div className="min-w-0 space-y-4">
          <div>
            <h3 className="truncate text-sm font-semibold text-foreground">{item.originalFilename}</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              {item.mimeType} · {formatBytes(item.sizeBytes)} · Uploaded {formatDate(item.createdAt)}
            </p>
            <p className="mt-1 break-all text-xs text-muted-foreground">URL: {src}</p>
          </div>

          <AltTextForm item={item} />
          <ReplaceForm item={item} />
          <DeleteForm item={item} />
        </div>
      </div>
    </article>
  );
}

export function MediaLibrary({ initialMedia }: { initialMedia: MediaRecord[] }) {
  return (
    <div className="space-y-6">
      <MediaUploadForm />

      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-foreground">Uploaded images</h2>
          <p className="text-sm text-muted-foreground">{initialMedia.length} item(s)</p>
        </div>

        {initialMedia.length === 0 ? (
          <div className="rounded-lg border border-dashed p-8 text-center">
            <p className="text-sm font-medium text-foreground">No images uploaded yet</p>
            <p className="mt-2 text-sm text-muted-foreground">
              Upload your first image. It will be stored privately and ready for later CMS features.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {initialMedia.map((item) => (
              <MediaCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
