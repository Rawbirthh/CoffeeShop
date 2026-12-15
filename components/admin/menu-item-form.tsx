"use client"; // needs useActionState and interactive media picker

import Image from "next/image";
import { useActionState, useState } from "react";
import { saveMenuItem, type MenuItemFormState } from "@/actions/menu-item";
import { MediaPicker } from "@/components/admin/media-picker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MENU_ITEM_CURRENCY } from "@/validations/menu-item";
import type { CategoryRecord } from "@/models/category";
import type { MediaRecord } from "@/models/media";

export type MenuItemFormValue = {
  id: number;
  name: string;
  slug: string;
  shortDescription: string;
  longDescription: string;
  price: string;
  currency: string;
  categoryId: number;
  imageMediaId: number | null;
  isVisible: boolean;
  isAvailable: boolean;
  isFeatured: boolean;
  isSeasonalSpecial: boolean;
  highlightLabel: string;
  isArchived: boolean;
  displayOrder: number;
};

type Props = {
  item?: MenuItemFormValue;
  categories: CategoryRecord[];
  media: MediaRecord[];
};

function mediaPath(storedFilename: string): string {
  return `/media/${encodeURIComponent(storedFilename)}`;
}

function formatPricePreview(price: string, currency: string): string {
  const amount = Number(price);
  if (!Number.isFinite(amount)) return `${currency} 0.00`;
  return `${currency} ${amount.toFixed(2)}`;
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}

export function MenuItemForm({ item, categories, media }: Props) {
  const [state, formAction, pending] = useActionState<MenuItemFormState, FormData>(
    saveMenuItem,
    null,
  );
  const [imageMediaId, setImageMediaId] = useState<number | null>(item?.imageMediaId ?? null);
  const [name, setName] = useState(item?.name ?? "");
  const [shortDescription, setShortDescription] = useState(item?.shortDescription ?? "");
  const [price, setPrice] = useState(item?.price ?? "");
  const [isAvailable, setIsAvailable] = useState(item?.isAvailable ?? true);
  const selectedImage = media.find((entry) => entry.id === imageMediaId) ?? null;
  const availableCategories = categories.filter((category) => category.isActive || category.id === item?.categoryId);

  return (
    <form action={formAction} className="space-y-6">
      {item ? <input type="hidden" name="id" value={item.id} /> : null}
      <input type="hidden" name="imageMediaId" value={imageMediaId ?? ""} />
      <input type="hidden" name="currency" value={item?.currency ?? MENU_ITEM_CURRENCY} />

      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input
          id="name"
          name="name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={120}
          aria-invalid={!!state?.errors?.name}
        />
        <FieldError message={state?.errors?.name?.[0]} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="slug">Slug</Label>
        <Input
          id="slug"
          name="slug"
          defaultValue={item?.slug ?? ""}
          required
          maxLength={80}
          placeholder="cappuccino"
          aria-invalid={!!state?.errors?.slug}
        />
        <FieldError message={state?.errors?.slug?.[0]} />
        <p className="text-xs text-muted-foreground">Lowercase letters, numbers, and hyphens only.</p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="categoryId">Category</Label>
        <select
          id="categoryId"
          name="categoryId"
          defaultValue={item?.categoryId ?? ""}
          required
          aria-invalid={!!state?.errors?.categoryId}
          className="border-input bg-background h-10 w-full rounded-md border px-3 text-sm"
        >
          <option value="">Select a category</option>
          {availableCategories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
              {!category.isActive ? " (inactive)" : ""}
            </option>
          ))}
        </select>
        <FieldError message={state?.errors?.categoryId?.[0]} />
        {availableCategories.length === 0 ? (
          <p className="text-xs text-muted-foreground">Create an active category first.</p>
        ) : null}
      </div>

      <div className="space-y-2">
        <Label htmlFor="shortDescription">Short description</Label>
        <textarea
          id="shortDescription"
          name="shortDescription"
          value={shortDescription}
          onChange={(e) => setShortDescription(e.target.value)}
          required
          maxLength={200}
          rows={3}
          aria-invalid={!!state?.errors?.shortDescription}
          className="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex min-h-20 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        />
        <FieldError message={state?.errors?.shortDescription?.[0]} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="longDescription">Long description (optional)</Label>
        <textarea
          id="longDescription"
          name="longDescription"
          defaultValue={item?.longDescription ?? ""}
          maxLength={2000}
          rows={5}
          aria-invalid={!!state?.errors?.longDescription}
          className="border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex min-h-24 w-full rounded-md border px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
        />
        <FieldError message={state?.errors?.longDescription?.[0]} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="price">Price</Label>
          <Input
            id="price"
            name="price"
            inputMode="decimal"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
            placeholder="0.00"
            aria-invalid={!!state?.errors?.price}
          />
          <FieldError message={state?.errors?.price?.[0]} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="currencyDisplay">Currency</Label>
          <Input id="currencyDisplay" value={item?.currency ?? MENU_ITEM_CURRENCY} disabled readOnly />
          <p className="text-xs text-muted-foreground">Configured shop currency (single-currency).</p>
          <FieldError message={state?.errors?.currency?.[0]} />
        </div>
      </div>

      <div className="space-y-3 rounded-lg border p-4">
        <div>
          <p className="text-sm font-medium text-foreground">Item image</p>
          <p className="mt-1 text-sm text-muted-foreground">Optional. Choose an image from the Media Library.</p>
        </div>

        {selectedImage ? (
          <div className="flex items-center gap-3 rounded-md border p-3">
            <Image
              src={mediaPath(selectedImage.storedFilename)}
              alt={selectedImage.altText || "Menu item image preview"}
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

        <MediaPicker media={media} selectedId={imageMediaId} onSelect={(entry) => setImageMediaId(entry.id)} />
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
            defaultValue={item?.displayOrder ?? 0}
            aria-invalid={!!state?.errors?.displayOrder}
          />
          <FieldError message={state?.errors?.displayOrder?.[0]} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="highlightLabel">Highlight label (optional)</Label>
          <Input
            id="highlightLabel"
            name="highlightLabel"
            defaultValue={item?.highlightLabel ?? ""}
            maxLength={40}
            placeholder="Seasonal"
            aria-invalid={!!state?.errors?.highlightLabel}
          />
          <p className="text-xs text-muted-foreground">Shown when this item is marked as a seasonal/special highlight.</p>
          <FieldError message={state?.errors?.highlightLabel?.[0]} />
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium leading-none">Status</p>
        <div className="space-y-2 rounded-md border px-3 py-3">
          <label className="flex items-center gap-3 text-sm">
            <input id="isVisible" name="isVisible" type="checkbox" defaultChecked={item?.isVisible ?? true} className="h-4 w-4" />
            Visible on public menu (when category is active)
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input
              id="isAvailable"
              name="isAvailable"
              type="checkbox"
              defaultChecked={item?.isAvailable ?? true}
              className="h-4 w-4"
              onChange={(e) => setIsAvailable(e.target.checked)}
            />
            Available (uncheck to show “Unavailable”)
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input id="isFeatured" name="isFeatured" type="checkbox" defaultChecked={item?.isFeatured ?? false} className="h-4 w-4" />
            Featured item
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input
              id="isSeasonalSpecial"
              name="isSeasonalSpecial"
              type="checkbox"
              defaultChecked={item?.isSeasonalSpecial ?? false}
              className="h-4 w-4"
            />
            Seasonal / special highlight
          </label>
        </div>
      </div>

      <div className="rounded-lg border bg-secondary/20 p-4">
        <p className="text-sm font-medium text-foreground">Public card preview</p>
        <div className="mt-3 flex gap-3 rounded-md border bg-background p-3">
          {selectedImage ? (
            <Image
              src={mediaPath(selectedImage.storedFilename)}
              alt={selectedImage.altText || "Preview image"}
              width={72}
              height={72}
              className="h-18 w-18 rounded object-cover"
              unoptimized
            />
          ) : (
            <div className="flex h-18 w-18 items-center justify-center rounded border border-dashed text-xs text-muted-foreground">
              No image
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium text-foreground">{name || "Menu item name"}</p>
              <p className="shrink-0 text-sm text-foreground">{formatPricePreview(price, item?.currency ?? MENU_ITEM_CURRENCY)}</p>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{shortDescription || "Short description preview."}</p>
            {!isAvailable ? <p className="mt-2 text-xs font-medium text-muted-foreground">Unavailable</p> : null}
          </div>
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
        {pending ? "Saving..." : item ? "Save menu item" : "Create menu item"}
      </Button>
    </form>
  );
}
