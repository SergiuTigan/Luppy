import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';

import { UpdateAnimalDto } from '../animals/dto';
import { CreateVaccinationDto } from '../vaccinations/dto';
import { CreateWeightDto } from '../weights/dto';
import { isFutureDate, isRealDate } from './input-validators';

function invalidFields<T extends object>(cls: new () => T, body: object): string[] {
  const dto = plainToInstance(cls, body, { enableImplicitConversion: true });
  return validateSync(dto, { whitelist: true, forbidNonWhitelisted: true }).map((e) => e.property);
}

describe('input validators', () => {
  it('accepts only real calendar dates', () => {
    expect(isRealDate('2024-02-29')).toBe(true);
    expect(isRealDate('2026-02-29')).toBe(false);
    expect(isRealDate('2026-13-01')).toBe(false);
    expect(isRealDate('2026-05')).toBe(false);
    expect(isRealDate('2026-05', true)).toBe(true);
    expect(isRealDate('2026', true)).toBe(true);
  });

  it('does not treat "today" in an eastern time zone as the future', () => {
    const lateUtc = new Date('2026-05-01T22:30:00Z'); // already 2 May in Romania
    expect(isFutureDate('2026-05-02', lateUtc)).toBe(false);
    expect(isFutureDate('2026-05-03', lateUtc)).toBe(true);
    expect(isFutureDate('2026-05', lateUtc)).toBe(false);
    expect(isFutureDate('2027', lateUtc)).toBe(true);
  });

  it('rejects client-supplied provenance and recordedById', () => {
    const body = { on: '2026-01-01', kg: 4, provenance: 'VET', recordedById: 'x' };
    expect(invalidFields(CreateWeightDto, body).sort()).toEqual(['provenance', 'recordedById']);
  });

  it('on update, lets null clear optional fields but not required ones', () => {
    expect(invalidFields(UpdateAnimalDto, {})).toEqual([]);
    expect(invalidFields(UpdateAnimalDto, { microchip: null, note: null })).toEqual([]);
    expect(invalidFields(UpdateAnimalDto, { callName: null, neutered: null }).sort()).toEqual([
      'callName',
      'neutered',
    ]);
  });

  it('requires at least one non-blank disease', () => {
    const base = { product: 'Nobivac', givenOn: '2026-01' };
    expect(invalidFields(CreateVaccinationDto, { ...base, disease: ['rabies'] })).toEqual([]);
    expect(invalidFields(CreateVaccinationDto, { ...base, disease: [] })).toEqual(['disease']);
    expect(invalidFields(CreateVaccinationDto, { ...base, disease: [' '] })).toEqual(['disease']);
  });
});
