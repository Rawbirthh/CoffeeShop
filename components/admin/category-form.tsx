"use client"; // needs useActionState and interactive media picker

import Image from "next/image";
import { useActionState, useState } from "react";
import { saveCategory, type CategoryFormState } from "@/actions/category";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
// Native textarea keeps this form simple and avoids adding a new UI dependency.
import type { CategoryRecord } from "@/models/category";
import type { MediaRecord } from "@/models/media";

type Props = {
  category?: CategoryRecord;
  media: MediaRecord[];
};

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}

export function CategoryForm({ category, media }: Props) {
  const [state, formAction, pending] = useActionState<CategoryFormState, FormData>(
    saveCategory,
    null,
  );
  const [imageMediaId, setImageMediaId] = useState<number | null>(category?.imageMediaId ?? null);
  const selectedImage = media.find((item) => item.id === imageMediaId) ?? null;

  return (
    <form action={formAction} className="space-y-6">
      {category ? <input type="hidden" name="id" value={category.id} /> : null}
      <input type="hidden" name="imageMediaId" value={imageMediaId ?? ""} />

      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          name="name"
          defaultValue={category?.name ?? ""}
          required
          maxLength={80}
          aria-invalid={!!state?.errors?.name}
        />
        <FieldError message={state?.errors?.name?.[0]} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="slug">Slug</Label>
        <Input
          id="slug"
          name="slug"
          defaultValue={category?.slug ?? ""}
          required
          maxLength={80}
          placeholder="hot-drinks"
          aria-invalid={!!state?.errors?.slug}
        />
        <FieldError message={state?.errors?.slug?.[0]} />
        <p className="text-xs text-muted-foreground">Lowercase letters, numbers, and hyphens only.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <textarea
          id="description"
          name="description"
          defaultValue={category?.description ?? ""}
          maxLength={300}
          rows={4}
          aria-invalid={!!state?.errors?.description}
          className="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex min-h-24 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        />
        <FieldError message={state?.errors?.description?.[0]} />
        <p className="text-xs text-muted-foreground">Optional. Short text shown to admins and later on the public menu.</p>
      </div>

      <div className="space-y-3 rounded-lg border p-4">
        <div>
          <p className="text-sm font-medium text-foreground">Category image</p>
          <p className="mt-1 text-sm text-muted-foreground">Optional. Choose an image from the Media Library.</p>
        </div>

        {selectedImage ? (
          <div className="flex items-center gap-3 rounded-md border p-3">
            <Image
              src={mediaPath(selectedImage.storedFilename)}
              alt={selectedImage.altText || "Category image preview"}
              width={56}
              height={56}
              className="h-14 w-14 rounded object-cover"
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
          <Label htmlFor="displayOrder">Display order</Label>
          <Input
            id="displayOrder"
            name="displayOrder"
            type="number"
            min={0}
            max={9999}
            defaultValue={category?.displayOrder ?? 0}
            aria-invalid={!!state?.errors?.displayOrder}
          />
          <FieldError message={state?.errors?.displayOrder?.[0]} />
          <p className="text-xs text-muted-foreground">Lower numbers appear first.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="isActive">Visibility</Label>
          <div className="flex items-center gap-3 rounded-md border px-3 py-2">
            <input
              id="isActive"
              name="isActive"
              type="checkbox"
              defaultChecked={category?.isActive ?? true}
              className="h-4 w-4"
            />
            <span className="text-sm text-foreground">Active (can be shown publicly later)</span>
          </div>
          <FieldError message={state?.errors?.isActive?.[0]} />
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
        {pending ? "Saving..." : category ? "Save category" : "Create category"}
      </Button>
    </form>
  );
}
