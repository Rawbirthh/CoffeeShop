"use client"; // needs useActionState for form submission feedback

import { useActionState } from "react";
import { submitContactMessage } from "@/actions/contact-form";
import type { ContactMessageFormState } from "@/validations/contact-message";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

function FieldError({ message, id }: { message?: string; id: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-sm text-destructive" role="status">
      {message}
    </p>
  );
}

export function ContactForm() {
  const [state, formAction, pending] = useActionState<ContactMessageFormState, FormData>(
    submitContactMessage,
    null,
  );

  const nameError = state?.errors?.name?.[0];
  const emailError = state?.errors?.email?.[0];
  const subjectError = state?.errors?.subject?.[0];
  const messageError = state?.errors?.message?.[0];
  const formError = state?.errors?.form?.[0];

  return (
    <form action={formAction} className="mt-6 space-y-5" noValidate>
      {/* Honeypot field: hidden from real visitors, left for bots to fill. */}
      <div className="absolute left-[-10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
        <Label htmlFor="website">Website</Label>
        <Input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          defaultValue=""
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="name">Name</Label>
          <Input
            id="name"
            name="name"
            type="text"
            autoComplete="name"
            required
            maxLength={80}
            aria-invalid={!!nameError}
            aria-describedby={nameError ? "name-error" : undefined}
            placeholder="Your name"
          />
          <FieldError id="name-error" message={nameError} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            maxLength={254}
            aria-invalid={!!emailError}
            aria-describedby={emailError ? "email-error" : undefined}
            placeholder="you@example.com"
          />
          <FieldError id="email-error" message={emailError} />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="subject">
          Subject <span className="font-normal text-muted-foreground">(optional)</span>
        </Label>
        <Input
          id="subject"
          name="subject"
          type="text"
          maxLength={120}
          aria-invalid={!!subjectError}
          aria-describedby={subjectError ? "subject-error" : undefined}
          placeholder="What is this about?"
        />
        <FieldError id="subject-error" message={subjectError} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="message">Message</Label>
        <Textarea
          id="message"
          name="message"
          required
          minLength={10}
          maxLength={2000}
          rows={6}
          aria-invalid={!!messageError}
          aria-describedby={messageError ? "message-error" : undefined}
          placeholder="How can we help?"
        />
        <FieldError id="message-error" message={messageError} />
      </div>

      {formError ? (
        <p className="text-sm text-destructive" role="alert">
          {formError}
        </p>
      ) : null}

      {state?.success ? (
        <p className="rounded-md border border-border bg-secondary/30 px-4 py-3 text-sm text-foreground" role="status">
          {state.success}
        </p>
      ) : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Sending..." : "Send message"}
      </Button>
    </form>
  );
}
