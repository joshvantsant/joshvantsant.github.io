import { MantaRay } from '@/components/intro/MantaRay';

/**
 * Tile for the future manta-ray project: the live drawing, softly blurred, under an
 * "In progress" label. Not a link, because there is no project page yet.
 */
export function UpcomingCard() {
  return (
    <div role="img" aria-label="Manta ray, a future bio-inspired project, in progress" className="relative aspect-[3/2]">
      <div className="absolute inset-0 bg-muted blur-[3.5px]">
        <MantaRay />
      </div>
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap bg-background text-foreground font-mono text-xs uppercase tracking-wider px-3 py-1.5 shadow-sm dark:border dark:border-border">
        In progress
      </span>
    </div>
  );
}
