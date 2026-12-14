"use client"; // needs useActionState, so it must run in the browser

import { useActionState, useEffect, useRef } from "react";
import { uploadMedia, type MediaFormState } from "@/actions/media";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function MediaUploadForm() {
  const [state, formAction, pending] = useActionState<MediaFormState, FormData>(uploadMedia, null);
  const formRef = useRef<HTMLFormElement>(null);

  // Clear the form after a successful upload so the same file isn't submitted twice.
  useEffect(() => {
    if (state?.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4 rounded-lg border bg-card p-5">
      <div>
        <h2 className="text-base font-semibold text-foreground">Upload image</h2>
        <p className="mt-1 text-sm text-muted-foreground">JPEG, PNG, or WebP. Maximum 5 MB.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="media-file">Image file</Label>
        <Input
          id="media-file"
          name="file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          required
          aria-invalid={!!state?.errors?.file}
          aria-describedby={state?.errors?.file ? "media-file-error" : undefined}
        />
        {state?.errors?.file && (
          <p id="media-file-error" className="text-sm text-destructive">
            {state.errors.file[0]}
          </p>
        )}
      </div>

      <div className="space-y-2">
        <Label htmlFor="media-alt">Alt text</Label>
        <Input
          id="media-alt"
          name="altText"
          type="text"
          maxLength={160}
          placeholder="Describe the image for screen readers"
          aria-invalid={!!state?.errors?.altText}
          aria-describedby={state?.errors?.altText ? "media-alt-error" : undefined}
        />
        {state?.errors?.altText && (
          <p id="media-alt-error" className="text-sm text-destructive">
            {state.errors.altText[0]}
          </p>
        )}
      </div>

      {state?.errors?.form && (
        <p role="alert" className="text-sm text-destructive">
          {state.errors.form[0]}
        </p>
      )}
      {state?.success && (
        <p role="status" className="text-sm text-foreground">
          {state.success}
        </p>
      )}

      <Button type="submit" disabled={pending}>
        {pending ? "Uploading..." : "Upload image"}
      </Button>
    </form>
  );
}
