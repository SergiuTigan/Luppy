'use client';

import type { ReactNode } from 'react';
import { dobbyPet } from '@/lib/api';
import { diseaseLabel, vaccineDiseases } from '@/lib/constants';
import {
  collectErrors,
  dateError,
  readOptional,
  readText,
  requiredError,
  todayIso,
} from '@/lib/form-values';
import type { Animal, CreateVaccinationRequest, Vaccination } from '@/lib/types';
import { CheckboxGroup, PartialDateField, TextField } from './form-fields';
import { RecordFormDialog } from './record-form-dialog';

function validate(form: FormData) {
  return collectErrors({
    product: requiredError(readText(form, 'product')),
    disease: form.getAll('disease').length > 0 ? undefined : 'Alege cel puțin o boală.',
    givenOn: dateError(readText(form, 'givenOn'), { required: true }),
    validUntil: dateError(readText(form, 'validUntil'), { allowFuture: true }),
    expiry: dateError(readText(form, 'expiry'), { allowFuture: true }),
  });
}

function toRequest(form: FormData): CreateVaccinationRequest {
  return {
    product: readText(form, 'product'),
    disease: form.getAll('disease').map(String),
    givenOn: readText(form, 'givenOn'),
    validUntil: readOptional(form, 'validUntil'),
    manufacturer: readOptional(form, 'manufacturer'),
    batch: readOptional(form, 'batch'),
    expiry: readOptional(form, 'expiry'),
    courseRole: readOptional(form, 'courseRole'),
    site: readOptional(form, 'site'),
    note: readOptional(form, 'note'),
  };
}

interface VaccinationFormDialogProps {
  trigger: ReactNode;
  animal: Animal;
  /** Set to edit; omit to add a new vaccination. */
  vaccination?: Vaccination;
  onSaved: (vaccination: Vaccination) => void;
}

export function VaccinationFormDialog({
  trigger,
  animal,
  vaccination,
  onSaved,
}: VaccinationFormDialogProps) {
  // Keep values the list doesn't offer, so editing never drops them.
  const diseases = [
    ...new Set([...vaccineDiseases[animal.species], ...(vaccination?.disease ?? [])]),
  ];
  return (
    <RecordFormDialog
      trigger={trigger}
      title={vaccination ? 'Editează vaccinarea' : 'Adaugă o vaccinare'}
      description="Găsești produsul și lotul pe eticheta din carnetul de sănătate."
      submitLabel="Salvează"
      successMessage="Vaccinarea a fost salvată."
      validate={validate}
      save={(form) =>
        vaccination
          ? dobbyPet.animals.updateVaccination(animal.id, vaccination.id, toRequest(form))
          : dobbyPet.animals.createVaccination(animal.id, toRequest(form))
      }
      onSaved={onSaved}
    >
      <TextField
        name="product"
        label="Produs *"
        maxLength={120}
        defaultValue={vaccination?.product}
      />
      <CheckboxGroup
        name="disease"
        label="Protejează împotriva *"
        options={diseases.map((value) => ({ value, label: diseaseLabel(value) }))}
        defaultValues={vaccination?.disease}
      />
      <PartialDateField
        name="givenOn"
        label="Data administrării *"
        defaultValue={vaccination?.givenOn ?? todayIso()}
        defaultPrecision={vaccination?.datePrecision}
      />
      <TextField
        name="validUntil"
        label="Valabil până la"
        type="date"
        defaultValue={vaccination?.validUntil ?? ''}
      />
      <TextField
        name="manufacturer"
        label="Producător"
        maxLength={120}
        defaultValue={vaccination?.manufacturer}
      />
      <TextField name="batch" label="Lot" maxLength={60} defaultValue={vaccination?.batch} />
      <TextField
        name="expiry"
        label="Expirarea flaconului"
        type="month"
        placeholder="AAAA-LL"
        defaultValue={vaccination?.expiry.slice(0, 7)}
      />
      <TextField
        name="courseRole"
        label="Rol în schemă"
        placeholder="ex. rapel"
        maxLength={120}
        defaultValue={vaccination?.courseRole ?? ''}
      />
      <TextField
        name="site"
        label="Loc administrare"
        maxLength={120}
        defaultValue={vaccination?.site ?? ''}
      />
      <TextField name="note" label="Notă" maxLength={2000} defaultValue={vaccination?.note ?? ''} />
    </RecordFormDialog>
  );
}
