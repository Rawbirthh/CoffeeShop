"use client"; // needs usePathname and mobile toggle state, so it must run in the browser

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ADMIN_NAV_ITEMS } from "@/components/admin/admin-nav-items";

export function AdminNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  // Close the mobile menu when Escape is pressed.
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div>
      <div className="flex items-center justify-between border-b bg-background px-4 py-3 md:hidden">
        <span className="text-sm font-medium text-muted-foreground">Workspace menu</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-expanded={open}
          aria-controls="admin-mobile-nav"
          aria-label={open ? "Close menu" : "Open menu"}
          onClick={() => setOpen((value) => !value)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          {open ? "Close" : "Menu"}
        </Button>
      </div>

      <nav
        id="admin-mobile-nav"
        aria-label="Admin sections"
        className={`${open ? "block" : "hidden"} border-b bg-background px-4 py-4 md:block md:min-h-[calc(100vh-73px)] md:border-b-0 md:border-r md:px-4 md:py-6`}
      >
        <p className="mb-3 px-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Workspace
        </p>
        <ul className="space-y-1">
          {ADMIN_NAV_ITEMS.map((item) => {
            const active = item.href === pathname;
            if (item.ready && item.href) {
              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between rounded-md px-3 py-2 text-sm transition-colors ${
                      active
                        ? "bg-secondary font-medium text-foreground"
                        : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            }

            // Not a link: this feature is not built yet, so we don't create a broken route.
            return (
              <li key={item.label}>
                <span className="flex items-center justify-between rounded-md px-3 py-2 text-sm text-muted-foreground/70">
                  <span>{item.label}</span>
                  <span className="rounded-full border px-2 py-0.5 text-[11px] leading-none text-muted-foreground">
                    Soon
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
