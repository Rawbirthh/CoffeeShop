"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { saveAboutContent, type AboutFormState } from "@/actions/about";
import type { AboutContentRecord } from "@/models/about";
import type { MediaRecord } from "@/models/media";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MediaPicker } from "@/components/admin/media-picker";

type Props = {
  content: AboutContentRecord;
  media: MediaRecord[];
};

type SectionDraft = {
  key: string;
  id?: number;
  heading: string;
  body: string;
  imageMediaId: number | null;
};

function makeKey() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function toDraft(section: AboutContentRecord["sections"][number]): SectionDraft {
  return {
    key: `section-${section.id}`,
    id: section.id,
    heading: section.heading,
    body: section.body,
    imageMediaId: section.imageMediaId,
  };
}

function emptySection(): SectionDraft {
  return { key: makeKey(), heading: "", body: "", imageMediaId: null };
}

function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}

function firstSectionError(errors?: Record<string, string[] | undefined>) {
  if (!errors) return undefined;
  for (const [key, value] of Object.entries(errors)) {
    if (key === "sections" || key.startsWith("sections.")) return value?.[0];
  }
  return undefined;
}

export function AboutForm({ content, media }: Props) {
  const [state, formAction, pending] = useActionState<AboutFormState, FormData>(saveAboutContent, null);
  const [heroImageMediaId, setHeroImageMediaId] = useState<number | null>(content.heroImageMediaId);
  const [sections, setSections] = useState<SectionDraft[]>(content.sections.map(toDraft));

  const sectionsJson = JSON.stringify(
    sections.map((section, index) => ({
      id: section.id,
      heading: section.heading,
      body: section.body,
      imageMediaId: section.imageMediaId,
      displayOrder: index,
    })),
  );

  const sectionError = firstSectionError(state?.errors);

  function updateSection(key: string, patch: Partial<SectionDraft>) {
    setSections((current) => current.map((section) => (section.key === key ? { ...section, ...patch } : section)));
  }

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="heroImageMediaId" value={heroImageMediaId ?? ""} />
      <input type="hidden" name="sectionsJson" value={sectionsJson} />

      {state?.errors?.form ? (
        <p className="rounded-md border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {state.errors.form[0]}
        </p>
      ) : null}

      <section className="space-y-4 rounded-lg border p-6">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Page intro</h2>
          <p className="mt-1 text-sm text-muted-foreground">Shown at the top of the public About page.</p>
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Page title</Label>
            <Input id="title" name="title" defaultValue={content.title} maxLength={120} required />
            <FieldError message={state?.errors?.title?.[0]} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="intro">Introduction</Label>
            <Textarea id="intro" name="intro" defaultValue={content.intro} maxLength={600} rows={4} required />
            <FieldError message={state?.errors?.intro?.[0]} />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <Label>Hero image (optional)</Label>
              {heroImageMediaId ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => setHeroImageMediaId(null)}>
                  Clear image
                </Button>
              ) : null}
            </div>
            <MediaPicker
              media={media}
              selectedId={heroImageMediaId}
              onSelect={(item) => setHeroImageMediaId(item.id)}
            />
            <FieldError message={state?.errors?.heroImageMediaId?.[0]} />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-foreground">Story sections</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Add, edit, remove, and reorder up to 8 sections. Sections render in this order on the public page.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            onClick={() => setSections((current) => [...current, emptySection()])}
            disabled={sections.length >= 8}
          >
            Add section
          </Button>
        </div>
        <div className="space-y-4">
          <FieldError message={sectionError} />
          {sections.length === 0 ? (
            <p className="rounded-md border border-dashed px-4 py-6 text-sm text-muted-foreground">
              No story sections yet. Add a section to tell your coffee shop story.
            </p>
          ) : null}

          {sections.map((section, index) => (
            <div key={section.key} className="space-y-4 rounded-lg border p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium text-foreground">Section {index + 1}</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSections((current) => moveItem(current, index, index - 1))}
                    disabled={index === 0}
                  >
                    Move up
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setSections((current) => moveItem(current, index, index + 1))}
                    disabled={index === sections.length - 1}
                  >
                    Move down
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSections((current) => current.filter((item) => item.key !== section.key))}
                  >
                    Remove
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor={`section-heading-${section.key}`}>Heading</Label>
                <Input
                  id={`section-heading-${section.key}`}
                  value={section.heading}
                  maxLength={120}
                  onChange={(event) => updateSection(section.key, { heading: event.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor={`section-body-${section.key}`}>Body</Label>
                <Textarea
                  id={`section-body-${section.key}`}
                  value={section.body}
                  maxLength={2000}
                  rows={5}
                  onChange={(event) => updateSection(section.key, { body: event.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <Label>Section image (optional)</Label>
                  {section.imageMediaId ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => updateSection(section.key, { imageMediaId: null })}
                    >
                      Clear image
                    </Button>
                  ) : null}
                </div>
                <MediaPicker
                  media={media}
                  selectedId={section.imageMediaId}
                  onSelect={(item) => updateSection(section.key, { imageMediaId: item.id })}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-lg border p-6">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Mission and values</h2>
          <p className="mt-1 text-sm text-muted-foreground">Optional blocks. Leave blank to hide them on the public page.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="missionTitle">Mission title</Label>
              <Input id="missionTitle" name="missionTitle" defaultValue={content.missionTitle} maxLength={120} />
              <FieldError message={state?.errors?.missionTitle?.[0]} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="missionBody">Mission text</Label>
              <Textarea id="missionBody" name="missionBody" defaultValue={content.missionBody} maxLength={1200} rows={4} />
              <FieldError message={state?.errors?.missionBody?.[0]} />
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="valuesTitle">Values title</Label>
              <Input id="valuesTitle" name="valuesTitle" defaultValue={content.valuesTitle} maxLength={120} />
              <FieldError message={state?.errors?.valuesTitle?.[0]} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="valuesBody">Values text</Label>
              <Textarea id="valuesBody" name="valuesBody" defaultValue={content.valuesBody} maxLength={1200} rows={4} />
              <FieldError message={state?.errors?.valuesBody?.[0]} />
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border p-6">
        <div>
          <h2 className="text-xl font-semibold text-foreground">Current public preview summary</h2>
          <p className="mt-1 text-sm text-muted-foreground">Quick check before you open the public page.</p>
        </div>
        <div className="space-y-2 text-sm text-muted-foreground">
          <p><span className="font-medium text-foreground">Title:</span> {content.title || "Not set yet"}</p>
          <p><span className="font-medium text-foreground">Story sections:</span> {content.sections.length}</p>
          <p><span className="font-medium text-foreground">Mission block:</span> {content.missionTitle || content.missionBody ? "Set" : "Hidden"}</p>
          <p><span className="font-medium text-foreground">Values block:</span> {content.valuesTitle || content.valuesBody ? "Set" : "Hidden"}</p>
          <p>
            <Link href="/about" className="font-medium text-foreground underline underline-offset-4" target="_blank">
              Open public About page
            </Link>
          </p>
        </div>
      </section>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Saving..." : "Save About page"}
        </Button>
        <p className="text-sm text-muted-foreground">Changes go live on the public About page after save.</p>
      </div>
    </form>
  );
}