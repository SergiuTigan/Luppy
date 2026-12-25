'use client';

import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { todayIso } from '@/lib/form-values';
import type { DatePrecision } from '@/lib/types';
import { useFieldError } from './record-form-dialog';

function ErrorText({ id, children }: { id: string; children?: string }) {
  if (!children) return null;
  return (
    <p id={id} role="alert" className="text-xs text-destructive">
      {children}
    </p>
  );
}

type TextFieldProps = Omit<ComponentProps<'input'>, 'id' | 'name'> & {
  name: string;
  label: string;
};

export function TextField({ name, label, ...props }: TextFieldProps) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        name={name}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        {...props}
      />
      <ErrorText id={`${id}-error`}>{error}</ErrorText>
    </div>
  );
}

interface ChoiceFieldProps<T extends string> {
  name: string;
  label: string;
  options: { value: T; label: string }[];
  defaultValue: T;
  onValueChange?: (value: T) => void;
}

/** Single choice as a row of buttons, submitted through a hidden input. */
export function ChoiceField<T extends string>({
  name,
  label,
  options,
  defaultValue,
  onValueChange,
}: ChoiceFieldProps<T>) {
  const id = useId();
  const [value, setValue] = useState(defaultValue);
  return (
    <div className="space-y-2" role="group" aria-labelledby={id}>
      <Label id={id}>{label}</Label>
      <div className="flex flex-wrap gap-1.5">
        {options.map((opt) => (
          <Button
            key={opt.value}
            type="button"
            size="sm"
            aria-pressed={value === opt.value}
            variant={value === opt.value ? 'secondary' : 'outline'}
            onClick={() => {
              setValue(opt.value);
              onValueChange?.(opt.value);
            }}
          >
            {opt.label}
          </Button>
        ))}
      </div>
      <input type="hidden" name={name} value={value} />
    </div>
  );
}

export function CheckboxField({
  name,
  label,
  defaultChecked,
  value,
}: {
  name: string;
  label: ReactNode;
  defaultChecked?: boolean;
  value?: string;
}) {
  return (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        name={name}
        value={value}
        defaultChecked={defaultChecked}
        className="size-4 accent-primary"
      />
      {label}
    </label>
  );
}

/** Several checkboxes sharing one name; read them with `form.getAll(name)`. */
export function CheckboxGroup({
  name,
  label,
  options,
  defaultValues = [],
}: {
  name: string;
  label: string;
  options: { value: string; label: string }[];
  defaultValues?: string[];
}) {
  const id = useId();
  const error = useFieldError(name);
  return (
    <div
      className="space-y-2"
      role="group"
      aria-labelledby={id}
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <Label id={id}>{label}</Label>
      <div className="grid grid-cols-2 gap-1.5">
        {options.map((opt) => (
          <CheckboxField
            key={opt.value}
            name={name}
            value={opt.value}
            label={opt.label}
            defaultChecked={defaultValues.includes(opt.value)}
          />
        ))}
      </div>
      <ErrorText id={`${id}-error`}>{error}</ErrorText>
    </div>
  );
}

const PRECISION_OPTIONS: { value: DatePrecision; label: string }[] = [
  { value: 'DAY', label: 'Zi exactă' },
  { value: 'MONTH', label: 'Doar luna' },
  { value: 'YEAR', label: 'Doar anul' },
];

/** A past date that may only be known to the month or year. */
export function PartialDateField({
  name,
  label,
  defaultValue = '',
  defaultPrecision = 'DAY',
}: {
  name: string;
  label: string;
  defaultValue?: string;
  defaultPrecision?: DatePrecision;
}) {
  const [precision, setPrecision] = useState(defaultPrecision);
  const today = todayIso();
  const length = { DAY: 10, MONTH: 7, YEAR: 4 }[precision];
  const inputProps = {
    DAY: { type: 'date', max: today },
    MONTH: { type: 'month', max: today.slice(0, 7), placeholder: 'AAAA-LL' },
    YEAR: { type: 'text', inputMode: 'numeric', maxLength: 4, placeholder: 'AAAA' },
  }[precision] as ComponentProps<'input'>;
  return (
    <div className="space-y-2">
      <TextField
        key={precision}
        name={name}
        label={label}
        defaultValue={defaultValue.length >= length ? defaultValue.slice(0, length) : ''}
        {...inputProps}
      />
      <ChoiceField
        name={`${name}Precision`}
        label="Cât de precis știi data?"
        options={PRECISION_OPTIONS}
        defaultValue={precision}
        onValueChange={setPrecision}
      />
    </div>
  );
}
