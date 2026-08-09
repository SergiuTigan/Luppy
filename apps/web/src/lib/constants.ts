import { AccountStatus } from '@luppy/shared-types';

// Human-facing label + color maps for shared enums. These are the generic
// equivalent of "enum → UI string" tables. Add new label maps here as you add
// domain enums to `@luppy/shared-types`.

export const accountStatusLabels: Record<AccountStatus, string> = {
  [AccountStatus.ACTIVE]: 'Active',
  [AccountStatus.INVITED]: 'Invited',
  [AccountStatus.LOCKED]: 'Locked',
  [AccountStatus.DISABLED]: 'Disabled',
};

// Tailwind utility classes used by <StatusBadge /> and similar UI. Colors are
// generic neutral/semantic placeholders — restyle them in your design step.
export const accountStatusColors: Record<AccountStatus, string> = {
  [AccountStatus.ACTIVE]: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
  [AccountStatus.INVITED]: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
  [AccountStatus.LOCKED]:
    'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
  [AccountStatus.DISABLED]: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300',
};
