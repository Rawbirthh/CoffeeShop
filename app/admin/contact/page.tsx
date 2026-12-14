import { ShopContactForm } from "@/components/admin/shop-contact-form";
import { getOrCreateShopContact } from "@/models/shop-contact";
import { requireAdmin } from "@/lib/session";
import { isSupportedTimeZone } from "@/validations/shop-contact";
import type { ShopContactRecord } from "@/models/shop-contact";

function toFormContact(contact: ShopContactRecord) {
  return {
    phone: contact.phone,
    email: contact.email,
    address: contact.address,
    mapUrl: contact.mapUrl,
    facebookUrl: contact.facebookUrl,
    instagramUrl: contact.instagramUrl,
    tiktokUrl: contact.tiktokUrl,
    xUrl: contact.xUrl,
    timezone: contact.timezone,
    temporaryNoticeEnabled: contact.temporaryNoticeEnabled,
    temporaryNotice: contact.temporaryNotice,
    openingHours: contact.openingHours.map((hour) => ({
      dayOfWeek: hour.dayOfWeek,
      isClosed: hour.isClosed,
      openTime: hour.openTime ?? "",
      closeTime: hour.closeTime ?? "",
    })),
  };
}

export type ShopContactFormContact = ReturnType<typeof toFormContact>;

const CURATED_TIMEZONES = [
  "UTC",
  "Asia/Phnom_Penh",
  "Asia/Bangkok",
  "Asia/Ho_Chi_Minh",
  "Asia/Singapore",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Asia/Shanghai",
  "Asia/Dubai",
  "Europe/London",
  "Europe/Paris",
  "America/New_York",
  "America/Los_Angeles",
  "Australia/Sydney",
] as const;

export default async function AdminContactPage() {
  await requireAdmin(); // every admin page starts with this line

  const contact = await getOrCreateShopContact();
  const timezoneOptions = Array.from(
    new Set([...CURATED_TIMEZONES, contact.timezone].filter((tz) => isSupportedTimeZone(tz))),
  );

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-muted-foreground">Content</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-foreground">
          Contact details
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
          Manage the public phone, email, address, map link, social links, opening hours, and
          temporary notice.
        </p>
      </div>

      <ShopContactForm contact={toFormContact(contact)} timezoneOptions={timezoneOptions} />
    </div>
  );
}
