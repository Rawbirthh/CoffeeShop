"use client"; // needs useActionState and interactive media pickers

import Image from "next/image";
import { useActionState, useState } from "react";
import { saveSiteSettings, type SiteSettingsFormState } from "@/actions/site-settings";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { MediaRecord } from "@/models/media";
import type { SiteSettingsRecord } from "@/models/site-settings";

type Props = {
  settings: SiteSettingsRecord;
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

export function SiteSettingsForm({ settings, media }: Props) {
  const [state, formAction, pending] = useActionState<SiteSettingsFormState, FormData>(
    saveSiteSettings,
    null,
  );
  const [logoMediaId, setLogoMediaId] = useState<number | null>(settings.logoMediaId);
  const [faviconMediaId, setFaviconMediaId] = useState<number | null>(settings.faviconMediaId);

  const selectedLogo = media.find((item) => item.id === logoMediaId) ?? null;
  const selectedFavicon = media.find((item) => item.id === faviconMediaId) ?? null;

  return (
    <form action={formAction} className="space-y-8">
      <input type="hidden" name="logoMediaId" value={logoMediaId ?? ""} />
      <input type="hidden" name="faviconMediaId" value={faviconMediaId ?? ""} />

      <section className="space-y-4 rounded-lg border p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Identity</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            These details appear in public branding and admin-managed site content.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="siteName">Site name</Label>
          <Input
            id="siteName"
            name="siteName"
            defaultValue={settings.siteName}
            required
            maxLength={80}
            aria-invalid={!!state?.errors?.siteName}
          />
          <FieldError message={state?.errors?.siteName?.[0]} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="tagline">Tagline</Label>
          <Input
            id="tagline"
            name="tagline"
            defaultValue={settings.tagline}
            maxLength={160}
            placeholder="Specialty coffee, served with care"
            aria-invalid={!!state?.errors?.tagline}
          />
          <FieldError message={state?.errors?.tagline?.[0]} />
          <p className="text-xs text-muted-foreground">Optional. Short description used in branding areas.</p>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Logo</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Choose an image from the Media Library. The public site header uses this logo.
          </p>
        </div>

        <SelectedImagePreview label="Logo" media={selectedLogo} onClear={() => setLogoMediaId(null)} />
        <MediaPicker
          media={media}
          selectedId={logoMediaId}
          onSelect={(item) => setLogoMediaId(item.id)}
        />
        <FieldError message={state?.errors?.logoMediaId?.[0]} />
      </section>

      <section className="space-y-4 rounded-lg border p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Favicon</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Optional favicon image reference. Public favicon wiring is finalized in later metadata work.
          </p>
        </div>

        <SelectedImagePreview label="Favicon" media={selectedFavicon} onClear={() => setFaviconMediaId(null)} />
        <MediaPicker
          media={media}
          selectedId={faviconMediaId}
          onSelect={(item) => setFaviconMediaId(item.id)}
        />
        <FieldError message={state?.errors?.faviconMediaId?.[0]} />
      </section>

      <section className="space-y-4 rounded-lg border p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Brand colors</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Optional hex colors for simple brand accents. Leave blank to use default theme colors.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="primaryColor">Primary color</Label>
            <Input
              id="primaryColor"
              name="primaryColor"
              defaultValue={settings.primaryColor ?? ""}
              placeholder="#6B4F3A"
              maxLength={7}
              aria-invalid={!!state?.errors?.primaryColor}
            />
            <FieldError message={state?.errors?.primaryColor?.[0]} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="accentColor">Accent color</Label>
            <Input
              id="accentColor"
              name="accentColor"
              defaultValue={settings.accentColor ?? ""}
              placeholder="#D4A373"
              maxLength={7}
              aria-invalid={!!state?.errors?.accentColor}
            />
            <FieldError message={state?.errors?.accentColor?.[0]} />
          </div>
        </div>
      </section>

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
        {pending ? "Saving..." : "Save settings"}
      </Button>
    </form>
  );
}
