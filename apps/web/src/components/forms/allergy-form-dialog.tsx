'use client';

import type { ReactNode } from 'react';
import { dobbyPet } from '@/lib/api';
import {
  collectErrors,
  dateError,
  readBoolean,
  readText,
  requiredError,
  todayIso,
} from '@/lib/form-values';
import type { Allergy, CreateAllergyRequest } from '@/lib/types';
import { CheckboxField, ChoiceField, TextField } from './form-fields';
import { RecordFormDialog } from './record-form-dialog';

// `severity` is free text in the schema; these are the values owners can pick.
const SEVERITIES = ['ușoară', 'moderată', 'severă'];

function validate(form: FormData) {
  return collectErrors({
    substance: requiredError(readText(form, 'substance')),
    reaction: requiredError(readText(form, 'reaction')),
    recordedOn: dateError(readText(form, 'recordedOn'), { required: true }),
  });
}

function toRequest(form: FormData): CreateAllergyRequest {
  return {
    substance: readText(form, 'substance'),
    reaction: readText(form, 'reaction'),
    severity: readText(form, 'severity'),
    recordedOn: readText(form, 'recordedOn'),
    showOnEmergencyCard: readBoolean(form, 'showOnEmergencyCard'),
  };
}

interface AllergyFormDialogProps {
  trigger: ReactNode;
  animalId: string;
  /** Set to edit; omit to add a new allergy. */
  allergy?: Allergy;
  onSaved: (allergy: Allergy) => void;
}

export function AllergyFormDialog({ trigger, animalId, allergy, onSaved }: AllergyFormDialogProps) {
  const today = todayIso();
  const severities = [...new Set([...SEVERITIES, ...(allergy ? [allergy.severity] : [])])];
  return (
    <RecordFormDialog
      trigger={trigger}
      title={allergy ? 'Editează alergia' : 'Adaugă o alergie'}
      description="Alergiile de pe cardul de urgență apar primele în fișă."
      submitLabel="Salvează"
      successMessage="Alergia a fost salvată."
      validate={validate}
      save={(form) =>
        allergy
          ? dobbyPet.animals.updateAllergy(animalId, allergy.id, toRequest(form))
          : dobbyPet.animals.createAllergy(animalId, toRequest(form))
      }
      onSaved={onSaved}
    >
      <TextField
        name="substance"
        label="Substanță *"
        placeholder="ex. pui"
        maxLength={120}
        defaultValue={allergy?.substance}
      />
      <TextField
        name="reaction"
        label="Reacție *"
        placeholder="ex. mâncărime, vărsături"
        maxLength={500}
        defaultValue={allergy?.reaction}
      />
      <ChoiceField
        name="severity"
        label="Severitate"
        options={severities.map((value) => ({ value, label: value }))}
        defaultValue={allergy?.severity ?? 'ușoară'}
      />
      <TextField
        name="recordedOn"
        label="Data observării *"
        type="date"
        max={today}
        defaultValue={allergy?.recordedOn ?? today}
      />
      <CheckboxField
        name="showOnEmergencyCard"
        label="Arată pe cardul de urgență"
        defaultChecked={allergy?.showOnEmergencyCard}
      />
    </RecordFormDialog>
  );
}
