"use client"; // needs useActionState and interactive media picker

import Image from "next/image";
import { useActionState, useState } from "react";
import { saveTestimonial, type TestimonialFormState } from "@/actions/testimonial";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { MediaRecord } from "@/models/media";
import type { TestimonialRecord } from "@/models/testimonial";

type Props = {
  testimonial?: TestimonialRecord;
  media: MediaRecord[];
};

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}

export function TestimonialForm({ testimonial, media }: Props) {
  const [state, formAction, pending] = useActionState<TestimonialFormState, FormData>(
    saveTestimonial,
    null,
  );
  const [imageMediaId, setImageMediaId] = useState<number | null>(testimonial?.imageMediaId ?? null);
  const selectedImage = media.find((item) => item.id === imageMediaId) ?? null;

  return (
    <form action={formAction} className="space-y-6">
      {testimonial ? <input type="hidden" name="id" value={testimonial.id} /> : null}
      <input type="hidden" name="imageMediaId" value={imageMediaId ?? ""} />

      <div className="space-y-2">
        <Label htmlFor="name">Customer name</Label>
        <Input
          id="name"
          name="name"
          defaultValue={testimonial?.name ?? ""}
          required
          maxLength={80}
          placeholder="e.g. Alex M."
          aria-invalid={!!state?.errors?.name}
        />
        <FieldError message={state?.errors?.name?.[0]} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="quote">Quote</Label>
        <Textarea
          id="quote"
          name="quote"
          defaultValue={testimonial?.quote ?? ""}
          required
          maxLength={500}
          rows={4}
          placeholder="What did they say about the coffee shop?"
          aria-invalid={!!state?.errors?.quote}
        />
        <FieldError message={state?.errors?.quote?.[0]} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="roleLabel">Role/context (optional)</Label>
        <Input
          id="roleLabel"
          name="roleLabel"
          defaultValue={testimonial?.roleLabel ?? ""}
          maxLength={80}
          placeholder="e.g. Regular customer"
          aria-invalid={!!state?.errors?.roleLabel}
        />
        <FieldError message={state?.errors?.roleLabel?.[0]} />
        <p className="text-xs text-muted-foreground">Optional short label shown under the name.</p>
      </div>

      <div className="space-y-3 rounded-lg border p-4">
        <div>
          <p className="text-sm font-medium text-foreground">Photo (optional)</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose an optional customer photo or avatar from the Media Library.
          </p>
        </div>

        {selectedImage ? (
          <div className="flex items-center gap-3 rounded-md border p-3">
            <Image
              src={mediaPath(selectedImage.storedFilename)}
              alt={selectedImage.altText || "Selected testimonial photo preview"}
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
          <p className="text-sm text-muted-foreground">No photo selected.</p>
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
            defaultValue={testimonial?.displayOrder ?? 0}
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
              defaultChecked={testimonial?.isVisible ?? true}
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
        {pending ? "Saving..." : testimonial ? "Save testimonial" : "Add testimonial"}
      </Button>
    </form>
  );
}
