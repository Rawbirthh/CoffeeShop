"use client"; // needs useActionState for form submission state

import { useActionState } from "react";
import { saveFaqEntry, type FaqFormState } from "@/actions/faq";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { FaqEntryRecord } from "@/models/faq";

type Props = {
  faqEntry?: FaqEntryRecord;
};

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-sm text-destructive">{message}</p>;
}

export function FaqForm({ faqEntry }: Props) {
  const [state, formAction, pending] = useActionState<FaqFormState, FormData>(saveFaqEntry, null);

  return (
    <form action={formAction} className="space-y-6">
      {faqEntry ? <input type="hidden" name="id" value={faqEntry.id} /> : null}

      <div className="space-y-2">
        <Label htmlFor="question">Question</Label>
        <Input
          id="question"
          name="question"
          defaultValue={faqEntry?.question ?? ""}
          required
          maxLength={160}
          placeholder="e.g. Do you have dairy-free milk?"
          aria-invalid={!!state?.errors?.question}
        />
        <FieldError message={state?.errors?.question?.[0]} />
      </div>

      <div className="space-y-2">
        <Label htmlFor="answer">Answer</Label>
        <Textarea
          id="answer"
          name="answer"
          defaultValue={faqEntry?.answer ?? ""}
          required
          maxLength={1200}
          rows={6}
          placeholder="Write a clear, helpful answer for customers."
          aria-invalid={!!state?.errors?.answer}
        />
        <FieldError message={state?.errors?.answer?.[0]} />
        <p className="text-xs text-muted-foreground">Plain text only. Keep answers factual and easy to scan.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="displayOrder">Display order</Label>
          <Input
            id="displayOrder"
            name="displayOrder"
            type="number"
            min={0}
            max={9999}
            defaultValue={faqEntry?.displayOrder ?? 0}
            aria-invalid={!!state?.errors?.displayOrder}
          />
          <FieldError message={state?.errors?.displayOrder?.[0]} />
          <p className="text-xs text-muted-foreground">Lower numbers appear first on the public FAQ page.</p>
        </div>

        <div className="flex items-end pb-2">
          <label className="flex min-h-11 items-center gap-3 text-sm text-foreground">
            <input
              type="checkbox"
              name="isVisible"
              defaultChecked={faqEntry?.isVisible ?? true}
              className="size-4 rounded border-input"
            />
            Visible on public FAQ page
          </label>
        </div>
      </div>

      {state?.errors?.form ? <p className="text-sm text-destructive">{state.errors.form[0]}</p> : null}

      <Button type="submit" disabled={pending}>
        {pending ? "Saving..." : faqEntry ? "Save FAQ" : "Create FAQ"}
      </Button>
    </form>
  );
}
