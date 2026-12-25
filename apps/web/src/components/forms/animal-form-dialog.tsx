'use client';

import type { ReactNode } from 'react';
import { dobbyPet } from '@/lib/api';
import { sexLabels, speciesLabels } from '@/lib/constants';
import {
  collectErrors,
  dateError,
  readBoolean,
  readOptional,
  readText,
  requiredError,
  todayIso,
} from '@/lib/form-values';
import type { Animal, CreateAnimalRequest, Sex, Species } from '@/lib/types';
import { CheckboxField, ChoiceField, PartialDateField, TextField } from './form-fields';
import { RecordFormDialog } from './record-form-dialog';

const SPECIES: Species[] = ['DOG', 'CAT'];
const SEXES: Sex[] = ['MALE', 'FEMALE'];

function validate(form: FormData) {
  const microchip = readText(form, 'microchip').replace(/[\s-]/g, '');
  return collectErrors({
    callName: requiredError(readText(form, 'callName')),
    breed: requiredError(readText(form, 'breed')),
    dobValue: dateError(readText(form, 'dobValue'), { required: true }),
    microchip:
      microchip && !/^[0-9A-Za-z]{9,15}$/.test(microchip)
        ? 'Microcipul are între 9 și 15 cifre.'
        : undefined,
    chipImplanted: dateError(readText(form, 'chipImplanted')),
    adopted: dateError(readText(form, 'adopted')),
  });
}

function toRequest(form: FormData): CreateAnimalRequest {
  return {
    callName: readText(form, 'callName'),
    registeredName: readOptional(form, 'registeredName'),
    species: readText(form, 'species') as Species,
    breed: readText(form, 'breed'),
    sex: readText(form, 'sex') as Sex,
    neutered: readBoolean(form, 'neutered'),
    dobValue: readText(form, 'dobValue'),
    dobEstimated: readBoolean(form, 'dobEstimated'),
    microchip: readOptional(form, 'microchip'),
    chipImplanted: readOptional(form, 'chipImplanted'),
    adopted: readOptional(form, 'adopted'),
    note: readOptional(form, 'note'),
  };
}

interface AnimalFormDialogProps {
  trigger: ReactNode;
  /** Set to edit; omit to add a new animal. */
  animal?: Animal;
  onSaved: (animal: Animal) => void;
}

export function AnimalFormDialog({ trigger, animal, onSaved }: AnimalFormDialogProps) {
  const today = todayIso();
  return (
    <RecordFormDialog
      trigger={trigger}
      title={animal ? `Editează datele lui ${animal.callName}` : 'Adaugă un animal'}
      description="Câmpurile marcate cu * sunt obligatorii."
      submitLabel={animal ? 'Salvează' : 'Adaugă animalul'}
      successMessage={animal ? 'Datele au fost salvate.' : 'Animalul a fost adăugat.'}
      validate={validate}
      save={(form) =>
        animal
          ? dobbyPet.animals.update(animal.id, toRequest(form))
          : dobbyPet.animals.create(toRequest(form))
      }
      onSaved={onSaved}
    >
      <TextField name="callName" label="Nume *" maxLength={80} defaultValue={animal?.callName} />
      <ChoiceField
        name="species"
        label="Specie"
        options={SPECIES.map((value) => ({ value, label: speciesLabels[value] }))}
        defaultValue={animal?.species ?? 'DOG'}
      />
      <TextField
        name="breed"
        label="Rasă *"
        placeholder="ex. Metis"
        maxLength={80}
        defaultValue={animal?.breed}
      />
      <ChoiceField
        name="sex"
        label="Sex"
        options={SEXES.map((value) => ({ value, label: sexLabels[value] }))}
        defaultValue={animal?.sex ?? 'MALE'}
      />
      <CheckboxField name="neutered" label="Sterilizat" defaultChecked={animal?.neutered} />
      <PartialDateField
        name="dobValue"
        label="Data nașterii *"
        defaultValue={animal?.dobValue}
        defaultPrecision={animal?.dobPrecision}
      />
      <CheckboxField
        name="dobEstimated"
        label="Data nașterii este estimată"
        defaultChecked={animal?.dobEstimated}
      />
      <TextField
        name="microchip"
        label="Microcip"
        inputMode="numeric"
        defaultValue={animal?.microchip ?? ''}
      />
      <TextField
        name="chipImplanted"
        label="Data implantării microcipului"
        type="date"
        max={today}
        defaultValue={animal?.chipImplanted ?? ''}
      />
      <TextField
        name="adopted"
        label="Data adopției"
        type="date"
        max={today}
        defaultValue={animal?.adopted ?? ''}
      />
      <TextField
        name="registeredName"
        label="Nume înregistrat (pedigree)"
        maxLength={120}
        defaultValue={animal?.registeredName ?? ''}
      />
      <TextField name="note" label="Notă" maxLength={2000} defaultValue={animal?.note ?? ''} />
    </RecordFormDialog>
  );
}
