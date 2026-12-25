'use client';

import type { ReactNode } from 'react';
import { dobbyPet } from '@/lib/api';
import { medicationStatusLabels } from '@/lib/constants';
import {
  collectErrors,
  dateError,
  readOptional,
  readText,
  requiredError,
  todayIso,
} from '@/lib/form-values';
import type { CreateMedicationRequest, Medication, MedicationStatus } from '@/lib/types';
import { ChoiceField, TextField } from './form-fields';
import { RecordFormDialog } from './record-form-dialog';

const STATUSES: MedicationStatus[] = ['ACTIVE', 'STOPPED'];

function validate(form: FormData) {
  return collectErrors({
    name: requiredError(readText(form, 'name')),
    dose: requiredError(readText(form, 'dose')),
    startedOn: dateError(readText(form, 'startedOn'), { required: true }),
    nextDue: dateError(readText(form, 'nextDue'), { allowFuture: true }),
    reviewOn: dateError(readText(form, 'reviewOn'), { allowFuture: true }),
  });
}

function toRequest(form: FormData): CreateMedicationRequest {
  return {
    name: readText(form, 'name'),
    activeIngredient: readOptional(form, 'activeIngredient'),
    dose: readText(form, 'dose'),
    startedOn: readText(form, 'startedOn'),
    nextDue: readOptional(form, 'nextDue'),
    reviewOn: readOptional(form, 'reviewOn'),
    status: readText(form, 'status') as MedicationStatus,
  };
}

interface MedicationFormDialogProps {
  trigger: ReactNode;
  animalId: string;
  /** Set to edit; omit to add a new medication. */
  medication?: Medication;
  onSaved: (medication: Medication) => void;
}

export function MedicationFormDialog({
  trigger,
  animalId,
  medication,
  onSaved,
}: MedicationFormDialogProps) {
  const today = todayIso();
  return (
    <RecordFormDialog
      trigger={trigger}
      title={medication ? 'Editează medicația' : 'Adaugă o medicație'}
      description="Notează doza așa cum a fost prescrisă."
      submitLabel="Salvează"
      successMessage="Medicația a fost salvată."
      validate={validate}
      save={(form) =>
        medication
          ? dobbyPet.animals.updateMedication(animalId, medication.id, toRequest(form))
          : dobbyPet.animals.createMedication(animalId, toRequest(form))
      }
      onSaved={onSaved}
    >
      <TextField name="name" label="Nume *" maxLength={120} defaultValue={medication?.name} />
      <TextField
        name="activeIngredient"
        label="Substanță activă"
        maxLength={120}
        defaultValue={medication?.activeIngredient ?? ''}
      />
      <TextField
        name="dose"
        label="Doză și frecvență *"
        placeholder="ex. 1 comprimat pe zi"
        maxLength={300}
        defaultValue={medication?.dose}
      />
      <TextField
        name="startedOn"
        label="Data începerii *"
        type="date"
        max={today}
        defaultValue={medication?.startedOn ?? today}
      />
      <TextField
        name="nextDue"
        label="Următoarea doză"
        type="date"
        defaultValue={medication?.nextDue ?? ''}
      />
      <TextField
        name="reviewOn"
        label="Data revizuirii"
        type="date"
        defaultValue={medication?.reviewOn ?? ''}
      />
      <ChoiceField
        name="status"
        label="Stare"
        options={STATUSES.map((value) => ({ value, label: medicationStatusLabels[value] }))}
        defaultValue={medication?.status ?? 'ACTIVE'}
      />
    </RecordFormDialog>
  );
}
