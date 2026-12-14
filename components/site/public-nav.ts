export type PublicNavItem = {
  label: string;
  href: string;
  // Only implemented public routes are enabled; prevents broken placeholder links.
  enabled: boolean;
};

// Single extension point for public navigation (Features 15/17/18 enable routes).
export const publicNavItems: PublicNavItem[] = [
  { label: "Home", href: "/", enabled: true },
  { label: "Menu", href: "/menu", enabled: false },
  { label: "About", href: "/about", enabled: true },
  { label: "Gallery", href: "/gallery", enabled: false },
  { label: "Contact", href: "/contact", enabled: false },
];

export function getEnabledPublicNavItems(): PublicNavItem[] {
  return publicNavItems.filter((item) => item.enabled);
}
