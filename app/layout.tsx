import type { Metadata } from "next";
import { Fraunces, Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/site/theme-provider";
import { getPublicSiteSettings } from "@/models/site-settings";
import { buildRootMetadata, EMPTY_PUBLIC_METADATA } from "@/lib/site-metadata";
import "./globals.css";

// Geist Sans is the default UI/body font for the whole app.
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

// Fraunces is used for big public headings only (applied via utility classes).
const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getPublicSiteSettings().catch(() => null);
  const siteName = settings?.siteName || "CoffeeShop";
  const tagline = settings?.tagline || "A small coffee shop website with a protected admin panel.";
  const defaultMeta = settings
    ? {
        title: settings.defaultMetaTitle,
        description: settings.defaultMetaDescription,
        socialImage: settings.defaultShareImage,
      }
    : EMPTY_PUBLIC_METADATA;

  return buildRootMetadata({
    defaultMeta,
    siteName,
    tagline,
    favicon: settings?.faviconMedia ?? null,
  });
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${fraunces.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
