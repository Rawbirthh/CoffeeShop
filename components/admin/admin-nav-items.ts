export type AdminNavItem = {
  label: string;
  href?: string;
  ready: boolean;
};

// Admin workspace sections. Items are links only when their feature is implemented.
export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  { label: "Dashboard", href: "/admin", ready: true },
  { label: "Site settings", href: "/admin/settings", ready: true },
  { label: "Page metadata", href: "/admin/metadata", ready: true },
  { label: "Media", href: "/admin/media", ready: true },
  { label: "Menu categories", href: "/admin/categories", ready: true },
  { label: "Menu items", href: "/admin/menu-items", ready: true },
  { label: "Homepage", href: "/admin/homepage", ready: true },
  { label: "About page", href: "/admin/about", ready: true },
  { label: "Gallery", href: "/admin/gallery", ready: true },
  { label: "Testimonials", href: "/admin/testimonials", ready: true },
  { label: "Announcements", href: "/admin/announcements", ready: true },
  { label: "FAQ", href: "/admin/faq", ready: true },
  { label: "Contact details", href: "/admin/contact", ready: true },
  { label: "Messages", href: "/admin/messages", ready: true },
];
