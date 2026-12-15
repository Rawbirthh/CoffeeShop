export type PublicNavItem = {
  label: string;
  href: string;
  // Only implemented public routes are enabled; prevents broken placeholder links.
  enabled: boolean;
};

// Single extension point for public navigation (implemented routes only).
export const publicNavItems: PublicNavItem[] = [
  { label: "Home", href: "/", enabled: true },
  { label: "Menu", href: "/menu", enabled: true },
  { label: "About", href: "/about", enabled: true },
  { label: "Gallery", href: "/gallery", enabled: true },
  { label: "FAQ", href: "/faq", enabled: true },
  { label: "Contact", href: "/contact", enabled: true },
];

export function getEnabledPublicNavItems(): PublicNavItem[] {
  return publicNavItems.filter((item) => item.enabled);
}
