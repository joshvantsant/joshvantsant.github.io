import { useState, type ReactNode } from 'react';
import { MantaRay } from '@/components/intro/MantaRay';
import { SteppingShoe } from '@/components/intro/SteppingShoe';

/** The future manta-ray project. */
export const UpcomingCard = () => (
  <InProgress label="Manta ray, a future bio-inspired project, in progress">
    {(hovered) => <MantaRay playing={hovered} />}
  </InProgress>
);

/** The current research project. */
export const ShoeCard = () => (
  <InProgress label="A shoe with a lattice sole taking a step, a current project, in progress">
    {(hovered) => <SteppingShoe playing={hovered} />}
  </InProgress>
);

/**
 * Tile for a project that has no page yet: a live drawing, softly blurred, under an
 * "In progress" label. It moves while the mouse is over it. Not a link.
 */
function InProgress({ label, children }: { label: string; children: (hovered: boolean) => ReactNode }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      role="img"
      aria-label={label}
      data-in-progress
      className="relative aspect-[3/2]"
    >
      <div className="absolute inset-0 bg-muted blur-[3.5px]">
        {children(hovered)}
      </div>
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap bg-background text-foreground font-mono text-xs uppercase tracking-wider px-3 py-1.5 shadow-sm dark:border dark:border-border">
        In progress
      </span>
    </div>
  );
}
