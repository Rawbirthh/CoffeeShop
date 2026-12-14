"use client"; // needs useActionState and interactive preview/inputs

import { useActionState, useState } from "react";
import { saveShopContact } from "@/actions/shop-contact";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { DAY_LABELS, type ShopContactFormState } from "@/validations/shop-contact";

type ContactFormValues = {
  phone: string;
  email: string;
  address: string;
  mapUrl: string;
  facebookUrl: string;
  instagramUrl: string;
  tiktokUrl: string;
  xUrl: string;
  timezone: string;
  temporaryNoticeEnabled: boolean;
  temporaryNotice: string;
  openingHours: Array<{
    dayOfWeek: number;
    isClosed: boolean;
    openTime: string;
    closeTime: string;
  }>;
};

type Props = {
  contact: ContactFormValues;
  timezoneOptions: string[];
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}

function hourFieldError(
  state: ShopContactFormState,
  dayOfWeek: number,
  field: "openTime" | "closeTime" | "dayOfWeek",
) {
  return state?.errors?.[`hours.${dayOfWeek}.${field}`]?.[0];
}

function formatHoursPreview(hours: ContactFormValues["openingHours"]) {
  return hours.map((hour) => {
    const label = DAY_LABELS[hour.dayOfWeek] ?? `Day ${hour.dayOfWeek + 1}`;
    if (hour.isClosed) return `${label}: Closed`;
    if (!hour.openTime || !hour.closeTime) return `${label}: Hours not set`;
    return `${label}: ${hour.openTime} - ${hour.closeTime}`;
  });
}

export function ShopContactForm({ contact, timezoneOptions }: Props) {
  const [state, formAction, pending] = useActionState<ShopContactFormState, FormData>(
    saveShopContact,
    null,
  );

  const [values, setValues] = useState<ContactFormValues>(contact);

  function updateField<K extends keyof ContactFormValues>(key: K, value: ContactFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function updateHour(dayOfWeek: number, patch: Partial<ContactFormValues["openingHours"][number]>) {
    setValues((prev) => ({
      ...prev,
      openingHours: prev.openingHours.map((hour) =>
        hour.dayOfWeek === dayOfWeek ? { ...hour, ...patch } : hour,
      ),
    }));
  }

  const previewHours = formatHoursPreview(values.openingHours);
  const noticePreview =
    values.temporaryNoticeEnabled && values.temporaryNotice.trim() !== ""
      ? values.temporaryNotice
      : null;

  return (
    <form action={formAction} className="space-y-8">
      <section className="space-y-4 rounded-lg border p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Contact details</h2>
          <p className="mt-1 text-sm text-muted-foreground">Public phone and email shown to visitors.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="phone">Phone number</Label>
            <Input
              id="phone"
              name="phone"
              value={values.phone}
              onChange={(e) => updateField("phone", e.target.value)}
              maxLength={30}
              placeholder="+855 12 345 678"
              aria-invalid={!!state?.errors?.phone}
            />
            <FieldError message={state?.errors?.phone?.[0]} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email address</Label>
            <Input
              id="email"
              name="email"
              type="email"
              value={values.email}
              onChange={(e) => updateField("email", e.target.value)}
              maxLength={254}
              placeholder="hello@coffeeshop.com"
              aria-invalid={!!state?.errors?.email}
            />
            <FieldError message={state?.errors?.email?.[0]} />
          </div>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Location</h2>
          <p className="mt-1 text-sm text-muted-foreground">Address and map/directions link for visitors.</p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="address">Address</Label>
          <Textarea
            id="address"
            name="address"
            value={values.address}
            onChange={(e) => updateField("address", e.target.value)}
            maxLength={300}
            rows={3}
            placeholder="Street, city, country"
            aria-invalid={!!state?.errors?.address}
          />
          <FieldError message={state?.errors?.address?.[0]} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="mapUrl">Map / directions URL</Label>
          <Input
            id="mapUrl"
            name="mapUrl"
            type="url"
            value={values.mapUrl}
            onChange={(e) => updateField("mapUrl", e.target.value)}
            maxLength={500}
            placeholder="https://maps.google.com/..."
            aria-invalid={!!state?.errors?.mapUrl}
          />
          <FieldError message={state?.errors?.mapUrl?.[0]} />
          <p className="text-xs text-muted-foreground">Use a full http:// or https:// link.</p>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Social links</h2>
          <p className="mt-1 text-sm text-muted-foreground">Optional public social profile URLs (https://).</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {([
            ["facebookUrl", "Facebook URL", "https://facebook.com/..."],
            ["instagramUrl", "Instagram URL", "https://instagram.com/..."],
            ["tiktokUrl", "TikTok URL", "https://tiktok.com/@..."],
            ["xUrl", "X URL", "https://x.com/..."],
          ] as const).map(([name, label, placeholder]) => (
            <div key={name} className="space-y-2">
              <Label htmlFor={name}>{label}</Label>
              <Input
                id={name}
                name={name}
                type="url"
                value={values[name]}
                onChange={(e) => updateField(name, e.target.value)}
                maxLength={500}
                placeholder={placeholder}
                aria-invalid={!!state?.errors?.[name]}
              />
              <FieldError message={state?.errors?.[name]?.[0]} />
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-4 rounded-lg border p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Opening hours</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Set regular hours for each day. Mark a day as closed if the shop is not open.
          </p>
        </div>

        <div className="space-y-3">
          {values.openingHours.map((hour) => {
            const label = DAY_LABELS[hour.dayOfWeek] ?? `Day ${hour.dayOfWeek}`;
            const openError = hourFieldError(state, hour.dayOfWeek, "openTime");
            const closeError = hourFieldError(state, hour.dayOfWeek, "closeTime");
            return (
              <fieldset key={hour.dayOfWeek} className="rounded-md border p-3">
                <legend className="sr-only">{label} opening hours</legend>

                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
                  <div className="flex items-center justify-between gap-3 sm:w-44 sm:flex-col sm:items-start sm:justify-start sm:pt-1">
                    <p className="text-sm font-medium text-foreground">{label}</p>
                    <label
                      htmlFor={`hours-${hour.dayOfWeek}-closed`}
                      className="inline-flex items-center gap-2 text-sm text-foreground"
                    >
                      <input
                        id={`hours-${hour.dayOfWeek}-closed`}
                        name={`hours.${hour.dayOfWeek}.isClosed`}
                        type="checkbox"
                        checked={hour.isClosed}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          updateHour(hour.dayOfWeek, {
                            isClosed: checked,
                            openTime: checked ? "" : hour.openTime,
                            closeTime: checked ? "" : hour.closeTime,
                          });
                        }}
                        className="h-4 w-4 rounded border-input"
                      />
                      <span>Closed</span>
                    </label>
                  </div>

                  <div className="grid flex-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label htmlFor={`hours-${hour.dayOfWeek}-open`}>Opens</Label>
                      <Input
                        id={`hours-${hour.dayOfWeek}-open`}
                        name={`hours.${hour.dayOfWeek}.openTime`}
                        type="time"
                        value={hour.openTime}
                        onChange={(e) => updateHour(hour.dayOfWeek, { openTime: e.target.value })}
                        disabled={hour.isClosed}
                        aria-invalid={!!openError}
                      />
                      <FieldError message={openError} />
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor={`hours-${hour.dayOfWeek}-close`}>Closes</Label>
                      <Input
                        id={`hours-${hour.dayOfWeek}-close`}
                        name={`hours.${hour.dayOfWeek}.closeTime`}
                        type="time"
                        value={hour.closeTime}
                        onChange={(e) => updateHour(hour.dayOfWeek, { closeTime: e.target.value })}
                        disabled={hour.isClosed}
                        aria-invalid={!!closeError}
                      />
                      <FieldError message={closeError} />
                    </div>
                  </div>
                </div>
              </fieldset>
            );
          })}
        </div>
        <FieldError message={state?.errors?.hours?.[0]} />
      </section>

      <section className="space-y-4 rounded-lg border p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Timezone and notice</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Timezone is used for public opening-hours display. Temporary notice is optional.
          </p>
        </div>

        <div className="space-y-2">
          <Label htmlFor="timezone">Shop timezone (IANA)</Label>
          <select
            id="timezone"
            name="timezone"
            value={values.timezone}
            onChange={(e) => updateField("timezone", e.target.value)}
            aria-invalid={!!state?.errors?.timezone}
            className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {timezoneOptions.map((tz) => (
              <option key={tz} value={tz}>
                {tz}
              </option>
            ))}
          </select>
          <FieldError message={state?.errors?.timezone?.[0]} />
        </div>

        <div className="flex items-center gap-2">
          <input
            id="temporaryNoticeEnabled"
            name="temporaryNoticeEnabled"
            type="checkbox"
            checked={values.temporaryNoticeEnabled}
            onChange={(e) => updateField("temporaryNoticeEnabled", e.target.checked)}
            className="h-4 w-4 rounded border-input"
          />
          <Label htmlFor="temporaryNoticeEnabled">Show temporary notice</Label>
        </div>

        <div className="space-y-2">
          <Label htmlFor="temporaryNotice">Temporary notice</Label>
          <Textarea
            id="temporaryNotice"
            name="temporaryNotice"
            value={values.temporaryNotice}
            onChange={(e) => updateField("temporaryNotice", e.target.value)}
            maxLength={240}
            rows={3}
            placeholder="Holiday hours: closed this Friday."
            aria-invalid={!!state?.errors?.temporaryNotice}
          />
          <FieldError message={state?.errors?.temporaryNotice?.[0]} />
          <p className="text-xs text-muted-foreground">Plain text only. Shown publicly only when enabled.</p>
        </div>
      </section>

      <section className="space-y-4 rounded-lg border bg-muted/20 p-5">
        <div>
          <h2 className="text-lg font-semibold text-foreground">Preview</h2>
          <p className="mt-1 text-sm text-muted-foreground">Simple preview of the saved public contact information (plain text).</p>
        </div>

        <div className="grid gap-4 text-sm sm:grid-cols-2">
          <div>
            <p className="font-medium text-foreground">Contact</p>
            <p className="mt-1 text-muted-foreground">{values.phone || "No phone number"}</p>
            <p className="text-muted-foreground">{values.email || "No email address"}</p>
          </div>
          <div>
            <p className="font-medium text-foreground">Location</p>
            <p className="mt-1 whitespace-pre-line text-muted-foreground">{values.address || "No address"}</p>
            <p className="break-all text-muted-foreground">{values.mapUrl || "No map link"}</p>
          </div>
          <div>
            <p className="font-medium text-foreground">Opening hours ({values.timezone})</p>
            <ul className="mt-1 space-y-1 text-muted-foreground">
              {previewHours.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-medium text-foreground">Temporary notice</p>
            <p className="mt-1 whitespace-pre-line text-muted-foreground">{noticePreview ?? "No active notice"}</p>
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
        {pending ? "Saving..." : "Save contact details"}
      </Button>
    </form>
  );
}
