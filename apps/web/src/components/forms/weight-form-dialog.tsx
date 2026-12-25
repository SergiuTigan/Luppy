'use client';

import type { ReactNode } from 'react';
import { dobbyPet } from '@/lib/api';
import {
  collectErrors,
  dateError,
  readDecimal,
  readOptional,
  readText,
  todayIso,
} from '@/lib/form-values';
import type { Weight } from '@/lib/types';
import { TextField } from './form-fields';
import { RecordFormDialog } from './record-form-dialog';

function validate(form: FormData) {
  const kg = readDecimal(form, 'kg');
  return collectErrors({
    kg: kg >= 0.01 && kg <= 200 ? undefined : 'Introdu o greutate între 0,01 și 200 kg.',
    on: dateError(readText(form, 'on'), { required: true }),
  });
}

interface WeightFormDialogProps {
  trigger: ReactNode;
  animalId: string;
  /** Set to edit; omit to add a new weight. */
  weight?: Weight;
  onSaved: (weight: Weight) => void;
}

export function WeightFormDialog({ trigger, animalId, weight, onSaved }: WeightFormDialogProps) {
  const today = todayIso();
  return (
    <RecordFormDialog
      trigger={trigger}
      title={weight ? 'Editează cântărirea' : 'Adaugă o cântărire'}
      description="Greutatea curentă se actualizează după cea mai recentă cântărire."
      submitLabel="Salvează"
      successMessage="Cântărirea a fost salvată."
      validate={validate}
      save={(form) => {
        const data = {
          // The API stores at most three decimals (grams).
          kg: Math.round(readDecimal(form, 'kg') * 1000) / 1000,
          on: readText(form, 'on'),
          note: readOptional(form, 'note'),
        };
        return weight
          ? dobbyPet.animals.updateWeight(animalId, weight.id, data)
          : dobbyPet.animals.createWeight(animalId, data);
      }}
      onSaved={onSaved}
    >
      <TextField
        name="kg"
        label="Greutate (kg) *"
        inputMode="decimal"
        placeholder="ex. 12,4"
        defaultValue={weight ? String(weight.kg).replace('.', ',') : ''}
      />
      <TextField
        name="on"
        label="Data *"
        type="date"
        max={today}
        defaultValue={weight?.on ?? today}
      />
      <TextField name="note" label="Notă" maxLength={2000} defaultValue={weight?.note ?? ''} />
    </RecordFormDialog>
  );
}
