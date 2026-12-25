'use client';

import { createContext, useContext, useState, type FormEvent, type ReactNode } from 'react';
import { AlertCircle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { ApiError } from '@/lib/api';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

/** Field name → Romanian error message. */
export type FieldErrors = Record<string, string>;

const FieldErrorsContext = createContext<FieldErrors>({});
export const useFieldError = (name: string): string | undefined =>
  useContext(FieldErrorsContext)[name];

interface RecordFormDialogProps<T> {
  trigger: ReactNode;
  title: string;
  description: string;
  submitLabel: string;
  successMessage: string;
  /** Returns the errors to show; an empty object lets the form submit. */
  validate: (form: FormData) => FieldErrors;
  save: (form: FormData) => Promise<T>;
  onSaved: (saved: T) => void;
  /** Uncontrolled fields from `form-fields.tsx`; closing the dialog resets them. */
  children: ReactNode;
}

// Shared shell for every owner data-entry form: trigger, validation, saving
// state and error reporting. The record-specific dialogs only supply fields.
export function RecordFormDialog<T>({
  trigger,
  title,
  description,
  submitLabel,
  successMessage,
  validate,
  save,
  onSaved,
  children,
}: RecordFormDialogProps<T>) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const handleOpenChange = (next: boolean) => {
    if (saving) return;
    setFieldErrors({});
    setFormError(null);
    setOpen(next);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const errors = validate(form);
    setFieldErrors(errors);
    setFormError(null);
    const [firstInvalid] = Object.keys(errors);
    if (firstInvalid) {
      // Long forms scroll, so bring the first problem into view.
      formElement.querySelector<HTMLElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }

    setSaving(true);
    try {
      const saved = await save(form);
      toast.success(successMessage);
      setOpen(false);
      onSaved(saved);
    } catch (err) {
      // A 400 message lists raw DTO property names, which mean nothing to the user.
      setFormError(
        err instanceof ApiError && err.status !== 400
          ? err.message
          : 'Nu am putut salva. Verifică datele și încearcă din nou.',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger render={trigger as React.ReactElement} />
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="grid gap-4">
          <FieldErrorsContext.Provider value={fieldErrors}>{children}</FieldErrorsContext.Provider>
          {formError && (
            <Alert variant="destructive">
              <AlertCircle />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={saving}
            >
              Anulează
            </Button>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="size-4 animate-spin" />}
              {submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
