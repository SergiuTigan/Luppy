import { ShieldCheck, Building2, ScanText, Cpu, UserRound } from 'lucide-react';
import { cn } from '@/lib/utils';
import { provenanceMeta, provenanceHueClasses } from '@/lib/constants';
import type { Provenance } from '@/lib/types';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

// The provenance stamp: the single most recurring visual element in Dobby Pet.
// Every clinical record card carries one of five stamps describing how the
// record entered the system. Hue + border "stroke" together make the state
// legible without reading the label (see globals.css `[data-stamp-stroke]`
// and lib/constants.ts `provenanceMeta`).
const provenanceIcons: Record<Provenance, typeof ShieldCheck> = {
  VET: ShieldCheck,
  IMPORTED: Building2,
  OCR: ScanText,
  DEVICE: Cpu,
  OWNER: UserRound,
};

interface ProvenanceStampProps {
  provenance: Provenance;
  /** Optional extra detail appended after the label, e.g. a person's name. */
  detail?: string | null;
  className?: string;
  size?: 'sm' | 'default';
}

export function ProvenanceStamp({
  provenance,
  detail,
  className,
  size = 'default',
}: ProvenanceStampProps) {
  const meta = provenanceMeta[provenance];
  const Icon = provenanceIcons[provenance];

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <span
            data-stamp-stroke={meta.stroke}
            className={cn(
              'inline-flex max-w-full items-center gap-1 rounded-full bg-transparent font-mono uppercase tracking-wide',
              size === 'sm' ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-0.5 text-xs',
              provenanceHueClasses[provenance],
              className,
            )}
          />
        }
      >
        <Icon className={size === 'sm' ? 'size-2.5 shrink-0' : 'size-3 shrink-0'} />
        <span className="truncate normal-case tracking-normal">{meta.label}</span>
        {detail && (
          <span className="truncate normal-case tracking-normal opacity-70">· {detail}</span>
        )}
      </TooltipTrigger>
      <TooltipContent>{meta.meaning}</TooltipContent>
    </Tooltip>
  );
}
