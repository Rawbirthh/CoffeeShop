"use client"; // interactive picker used by future CMS forms

import Image from "next/image";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { MediaRecord } from "@/models/media";

function mediaPublicPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

type Props = {
  media: MediaRecord[];
  selectedId?: number | null;
  onSelect: (media: MediaRecord) => void;
};

// Small reusable picker. Later CMS forms can render this and store the selected media id.
export function MediaPicker({ media, selectedId = null, onSelect }: Props) {
  const [open, setOpen] = useState(false);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" onClick={() => setOpen((value) => !value)}>
          {open ? "Close media picker" : "Choose from media library"}
        </Button>
        {selectedId ? <span className="text-sm text-muted-foreground">Selected ID: {selectedId}</span> : null}
      </div>

      {open && (
        <div className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
          {media.length === 0 ? (
            <p className="text-sm text-muted-foreground">No images available yet.</p>
          ) : (
            media.map((item) => {
              const src = mediaPublicPath(item.storedFilename);
              const selected = item.id === selectedId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelect(item);
                    setOpen(false);
                  }}
                  className={`flex items-center gap-3 rounded-md border p-2 text-left transition-colors hover:bg-secondary/40 ${
                    selected ? "ring-2 ring-foreground" : ""
                  }`}
                >
                  <Image
                    src={src}
                    alt={item.altText || "Uploaded image preview"}
                    width={64}
                    height={64}
                    className="h-16 w-16 rounded object-cover"
                    unoptimized
                  />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {item.originalFilename}
                    </span>
                    <span className="block text-xs text-muted-foreground">ID {item.id}</span>
                  </span>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
