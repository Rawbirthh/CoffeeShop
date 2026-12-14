export type AdminNavItem = {
  label: string;
  href?: string;
  ready: boolean;
};

// Only Dashboard is implemented now. Future sections are listed so the admin
// can see what's coming, but they are not links until their feature exists.
export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { label: "Dashboard", href: "/admin", ready: true },
  { label: "Site settings", href: "/admin/settings", ready: true },
  { label: "Media", href: "/admin/media", ready: true },
  { label: "Menu categories", href: "/admin/categories", ready: true },
  { label: "Menu items", href: "/admin/menu-items", ready: true },
  { label: "Homepage", href: "/admin/homepage", ready: true },
  { label: "About page", href: "/admin/about", ready: true },
  { label: "Gallery", href: "/admin/gallery", ready: true },
  { label: "Contact details", href: "/admin/contact", ready: true },
];
