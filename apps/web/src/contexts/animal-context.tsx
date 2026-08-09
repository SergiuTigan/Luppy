'use client';

import { createContext, useContext, type ReactNode } from 'react';
import type { Animal } from '@/lib/types';

interface AnimalContextValue {
  animal: Animal;
  refetch: () => void;
}

const AnimalContext = createContext<AnimalContextValue | null>(null);

export function AnimalProvider({
  animal,
  refetch,
  children,
}: AnimalContextValue & { children: ReactNode }) {
  return <AnimalContext.Provider value={{ animal, refetch }}>{children}</AnimalContext.Provider>;
}

/** Read the current animal within an `animals/[animalId]/*` route — set by the segment layout. */
export function useAnimal() {
  const ctx = useContext(AnimalContext);
  if (!ctx) throw new Error('useAnimal must be used within an animals/[animalId] route');
  return ctx;
}
