import { Dog, Cat } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Species } from '@/lib/types';

interface AnimalAvatarProps {
  species: Species;
  deceased?: boolean;
  className?: string;
  size?: 'sm' | 'default' | 'lg';
}

const sizeClasses = {
  sm: 'size-8',
  default: 'size-11',
  lg: 'size-16',
};

const iconSizeClasses = {
  sm: 'size-4',
  default: 'size-5',
  lg: 'size-7',
};

export function AnimalAvatar({
  species,
  deceased,
  className,
  size = 'default',
}: AnimalAvatarProps) {
  const Icon = species === 'CAT' ? Cat : Dog;
  return (
    <div
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full',
        deceased ? 'bg-muted' : 'bg-primary/10',
        sizeClasses[size],
        className,
      )}
    >
      <Icon
        className={cn(iconSizeClasses[size], deceased ? 'text-muted-foreground' : 'text-primary')}
      />
    </div>
  );
}
