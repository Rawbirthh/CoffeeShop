---
name: nextjs-mvc
description: Simple MVC pattern for this Next.js app: validation, model, action, and page templates to copy
compatibility: opencode
---

Use these templates as the shape of all code. Copy the style, not the names. Check the installed Next.js, Zod, and Prisma versions first; the templates assume Next.js 16, Zod 4, and Prisma 7.

## 1. Validation (`validations/project.ts`)

```ts
import { z } from "zod";

// One schema per form. These rules are the single source of truth.
export const projectSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  description: z.string().trim().min(1, "Description is required").max(2000),
  imageUrl: z.url("Enter a valid URL").or(z.literal("")),
  // A checkbox sends "on" when ticked and nothing when not.
  published: z.string().optional().transform((v) => v === "on"),
});

export type ProjectInput = z.infer<typeof projectSchema>;
```

## 2. Model (`models/project.ts`)

```ts
import { prisma } from "@/lib/prisma";
import type { ProjectInput } from "@/validations/project";

// Plain functions that only talk to the database.
export function getPublishedProjects() {
  return prisma.project.findMany({ where: { published: true }, orderBy: { order: "asc" } });
}
export function getAllProjects() {
  return prisma.project.findMany({ orderBy: { order: "asc" } });
}
export function getProject(id: number) {
  return prisma.project.findUnique({ where: { id } });
}
export function createProject(data: ProjectInput) {
  return prisma.project.create({ data });
}
export function updateProject(id: number, data: ProjectInput) {
  return prisma.project.update({ where: { id }, data });
}
export function deleteProject(id: number) {
  return prisma.project.delete({ where: { id } });
}
```

## 3. Action (`actions/project.ts`)

```ts
"use server"; // everything exported here can be called from the browser, so each action checks the admin itself

import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/session";
import { projectSchema } from "@/validations/project";
import { createProject, updateProject, deleteProject } from "@/models/project";

export type FormState = { errors?: Record<string, string[] | undefined> } | null;

export async function saveProject(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireAdmin();                                                    // 1. Is the caller the admin?

  const parsed = projectSchema.safeParse(Object.fromEntries(formData));    // 2. Is the input valid?
  if (!parsed.success) return { errors: z.flattenError(parsed.error).fieldErrors };

  const id = Number(formData.get("id")) || null;                           // 3. Save it through the model
  if (id) await updateProject(id, parsed.data);
  else await createProject(parsed.data);

  revalidatePath("/");                                                     // 4. Refresh public pages that show projects
  revalidatePath("/projects");
  redirect("/admin/projects");                                             // outside try/catch on purpose
}

export async function removeProject(formData: FormData) {
  await requireAdmin();
  const id = Number(formData.get("id"));
  if (!id) return;
  await deleteProject(id);
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath("/admin/projects");
}
```

## 4. Pages (the View)

Public page, a Server Component that reads through the model (`app/(site)/projects/page.tsx`):

```tsx
import { getPublishedProjects } from "@/models/project";

export default async function ProjectsPage() {
  const projects = await getPublishedProjects();
  return (
    <section className="mx-auto max-w-5xl px-6 py-20">
      <h1 className="text-4xl font-semibold tracking-tight">Projects</h1>
      <ul className="mt-10 grid gap-6 sm:grid-cols-2">
        {projects.map((p) => (
          <li key={p.id}>{p.title}</li>
        ))}
      </ul>
    </section>
  );
}
```

Admin edit page (`app/admin/projects/[id]/page.tsx`). `params` is a Promise in Next.js 16:

```tsx
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/session";
import { getProject } from "@/models/project";
import { ProjectForm } from "@/components/admin/project-form";

export default async function EditProjectPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();                       // every admin page starts with this line
  const { id } = await params;
  const project = await getProject(Number(id));
  if (!project) notFound();
  return <ProjectForm project={project} />;
}
```

Form component (`components/admin/project-form.tsx`):

```tsx
"use client"; // needs useActionState, so it must run in the browser

import { useActionState } from "react";
import { saveProject } from "@/actions/project";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function ProjectForm({ project }: { project?: { id: number; title: string } }) {
  const [state, formAction, pending] = useActionState(saveProject, null);
  return (
    <form action={formAction} className="space-y-4">
      {project && <input type="hidden" name="id" value={project.id} />}
      <Input name="title" defaultValue={project?.title} aria-invalid={!!state?.errors?.title} />
      {state?.errors?.title && <p className="text-sm text-destructive">{state.errors.title[0]}</p>}
      <Button type="submit" disabled={pending}>{pending ? "Saving..." : "Save changes"}</Button>
    </form>
  );
}
```

## Tests and checklist before finishing

- Add Vitest tests for the validation schema, model/action behavior, important component states, and any bug/security regression.
- Every admin action starts with `requireAdmin()`, then validates, then calls the model, then `revalidatePath`.
- Admin pages call `requireAdmin()` themselves; every protected route handler does too.
- Auth tests cover Argon2id, JWT verification failures, revocation, inactive/non-admin accounts, and direct action access.
- Test ID/owner checks to prevent IDOR. Do not trust hidden form fields.
- No Prisma import outside `models/` and the explicit auth/session helper in `lib/`.
- Run `pnpm verify` (or selected package-manager equivalent). Do not report done if tests, lint, typecheck, or required build fails or is skipped.
- No browser E2E framework. Supply a manual browser smoke checklist where full page flows need a real browser.
- No new folder beyond those allowed in `AGENTS.md`.
