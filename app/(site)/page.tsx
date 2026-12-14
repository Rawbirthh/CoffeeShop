import type { Metadata } from "next";
import { getPublicSiteSettings } from "@/models/site-settings";

export const metadata: Metadata = {
  title: "CoffeeShop",
  description: "A small coffee shop website, managed from a protected admin panel.",
};

// Public placeholder copy; full homepage CMS comes in Feature 9/14.
export default async function HomePage() {
  const settings = await getPublicSiteSettings();

  return (
    <section className="mx-auto max-w-3xl space-y-6 px-6 py-20 text-center">
      <h1 className="text-4xl font-semibold tracking-tight">Welcome to {settings.siteName}</h1>
      <p className="text-muted-foreground">
        {settings.tagline ||
          "Fresh coffee, served daily. This public site is managed from the protected admin panel — sign in via “Admin sign in” above."}
      </p>
    </section>
  );
}
