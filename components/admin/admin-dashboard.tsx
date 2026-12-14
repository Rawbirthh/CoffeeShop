import Link from "next/link";

const COMING_SOON = [
  "Site settings",
  "Media uploads",
  "Menu categories",
  "Menu items",
  "Homepage content",
  "About page",
  "Gallery",
  "Contact details",
];

export function AdminDashboard() {
  return (
    <section className="space-y-8">
      <div className="space-y-2">
        <p className="text-sm font-medium text-muted-foreground">CoffeeShop workspace</p>
        <h1 className="text-3xl font-semibold tracking-tight text-foreground">Dashboard</h1>
        <p className="max-w-2xl text-sm leading-6 text-muted-foreground sm:text-base">
          Manage your coffee shop website from here. Content tools will appear in
          this workspace as each feature is added.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <article className="rounded-xl border bg-card p-5 text-card-foreground">
          <p className="text-sm font-medium text-muted-foreground">Public website</p>
          <h2 className="mt-2 text-lg font-semibold tracking-tight">See what visitors see</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Open the public homepage to check the live site experience.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex text-sm font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
          >
            View public site
          </Link>
        </article>

        <article className="rounded-xl border bg-card p-5 text-card-foreground">
          <p className="text-sm font-medium text-muted-foreground">Account</p>
          <h2 className="mt-2 text-lg font-semibold tracking-tight">Administrator access</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            You are signed in. Use the Log out button in the top bar when you finish.
          </p>
          <p className="mt-4 text-sm text-muted-foreground">Role: Administrator</p>
        </article>

        <article className="rounded-xl border bg-card p-5 text-card-foreground sm:col-span-2 xl:col-span-1">
          <p className="text-sm font-medium text-muted-foreground">CMS status</p>
          <h2 className="mt-2 text-lg font-semibold tracking-tight">Content tools are next</h2>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            Menu, page, gallery, and contact editors are not available yet. They will be added in
            the next approved features.
          </p>
        </article>
      </div>

      <div className="rounded-xl border bg-card p-5 text-card-foreground">
        <div className="space-y-1">
          <h2 className="text-lg font-semibold tracking-tight">Coming next</h2>
          <p className="text-sm text-muted-foreground">
            These sections are planned. They will appear in the sidebar when their feature is ready.
          </p>
        </div>
        <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {COMING_SOON.map((label) => (
            <li
              key={label}
              className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
            >
              <span className="text-foreground">{label}</span>
              <span className="text-xs text-muted-foreground">Soon</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
