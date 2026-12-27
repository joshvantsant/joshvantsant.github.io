import { motion } from 'framer-motion';
import { Briefcase, ChevronDown, FlaskConical, Globe, GraduationCap } from 'lucide-react';
import type { Role, RoleKind } from '@/data/experience';
import { projects } from '@/data/projects';
import { cn } from '@/lib/utils';

export type Side = 'left' | 'right' | 'centre';

const kinds: Record<RoleKind, { label: string; icon: typeof Briefcase }> = {
  education: { label: 'Education', icon: GraduationCap },
  research: { label: 'Research', icon: FlaskConical },
  industry: { label: 'Industry', icon: Briefcase },
  overseas: { label: 'Overseas', icon: Globe },
};

// Every picture in src/assets/experience, by file name (= role id).
const photos = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../../assets/experience/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG}', {
      eager: true,
      query: '?url',
      import: 'default',
    }),
  ).map(([path, url]) => [path.split('/').pop()!.replace(/\.\w+$/, ''), url]),
);

export const projectsOf = (role: Role) =>
  (role.projects ?? []).flatMap((slug) => projects.find((p) => p.slug === slug) ?? []);

/** Photo in greyscale, colour on hover. An icon stands in until there is a photo. */
function Photo({ role, className }: { role: Role; className?: string }) {
  const Icon = kinds[role.kind].icon;
  const src = photos[role.id];
  return (
    <div className={cn('relative overflow-hidden bg-muted', className)}>
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          style={{ objectPosition: role.photoPosition }}
          className="absolute inset-0 size-full object-cover grayscale transition-[filter,scale] duration-700 group-hover:grayscale-0 group-hover:scale-105 group-data-[focused=true]:grayscale-0"
        />
      ) : (
        <Icon className="absolute inset-0 m-auto size-8 text-muted-foreground/50" strokeWidth={1} aria-hidden="true" />
      )}
    </div>
  );
}

interface RoleBodyProps {
  role: Role;
  /** Photo on the right instead of the left (computer only). */
  mirrored?: boolean;
  /** The dates are shown on the other side of the line. */
  periodOutside?: boolean;
  /** Part of another role: smaller, with an indented photo. */
  nested?: boolean;
  /** This is the copy at the top of the projects view. */
  focused?: boolean;
  /** Set once that copy starts moving, so small differences ease in. */
  expanded?: boolean;
  onOpen?: (id: string) => void;
}

/** What is inside a card. Used in the timeline and at the top of the projects view. */
export function RoleBody({ role, mirrored, periodOutside, nested, focused, expanded, onOpen }: RoleBodyProps) {
  const count = projectsOf(role).length;
  return (
    <div
      data-focused={focused}
      className={cn(
        'group relative flex-1 flex transition-colors',
        !nested && 'min-h-44',
        // Photos sit on the outside edge, so both halves mirror each other.
        mirrored && 'md:flex-row-reverse',
        count > 0 && !focused && 'hover:bg-accent/50',
      )}
    >
      {onOpen && count > 0 && (
        <button
          type="button"
          data-open-role={role.id}
          onClick={() => onOpen(role.id)}
          aria-haspopup="dialog"
          aria-label={`${role.title}: show projects`}
          className="absolute inset-0 z-10 cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground"
        />
      )}
      <div className="w-28 sm:w-40 md:w-28 lg:w-40 shrink-0 flex justify-end">
        <Photo
          role={role}
          className={cn('transition-[width] duration-500', nested && !expanded ? 'w-3/5' : 'w-full')}
        />
      </div>
      <div className={cn('flex-1 min-w-0 flex flex-col', nested ? 'px-4 lg:px-5 py-3.5 gap-1' : 'p-4 lg:p-5 gap-2')}>
        {!nested && <p className="text-xs text-muted-foreground md:hidden">{kinds[role.kind].label}</p>}
        <h3 className={cn('font-light tracking-wide leading-snug', nested ? 'text-sm lg:text-base' : 'text-base lg:text-lg')}>
          {role.title}
        </h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {role.organisation}
          <span
            className={cn(
              'block tabular-nums overflow-hidden transition-[max-height,opacity] duration-500',
              periodOutside && !expanded ? 'md:max-h-0 md:opacity-0' : 'max-h-6',
            )}
          >
            {role.period}
          </span>
        </p>
        <p className={cn('font-light text-muted-foreground leading-relaxed', nested ? 'text-xs' : 'text-sm')}>
          {role.description}
        </p>
        {count > 0 && (
          <span className="mt-auto pt-1 flex items-center gap-1 text-xs text-muted-foreground transition-colors group-hover:text-foreground">
            {count} {count === 1 ? 'project' : 'projects'}
            <ChevronDown
              className={cn('size-3.5 transition-transform duration-500', expanded && 'rotate-180')}
              aria-hidden="true"
            />
          </span>
        )}
      </div>
    </div>
  );
}

interface RoleCardProps {
  role: Role;
  side: Side;
  periodOutside?: boolean;
  /** Role that is in the projects view now, so its place here stays empty. */
  liftedId?: string;
  onOpen: (id: string) => void;
}

/** A card on the timeline, with its mark on the line. */
export function RoleCard({ role, side, periodOutside, liftedId, onOpen }: RoleCardProps) {
  return (
    <motion.div
      className="relative flex-1 flex flex-col"
      initial={{ opacity: 0, x: side === 'left' ? -32 : side === 'right' ? 32 : 0, y: side === 'centre' ? 24 : 0 }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
    >
      <Marker side={side} current={role.period.includes('present')} />
      <div className="flex-1 flex flex-col border border-border rounded-sm overflow-hidden bg-background">
        <div data-role={role.id} className={cn('flex-1 flex flex-col', liftedId === role.id && 'invisible')}>
          <RoleBody role={role} mirrored={side === 'right'} periodOutside={periodOutside} onOpen={onOpen} />
        </div>
        {role.within && (
          <div className="border-t border-border">
            <div data-role={role.within.id} className={cn(liftedId === role.within.id && 'invisible')}>
              <RoleBody role={role.within} nested onOpen={onOpen} />
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

/** Dot on the line, with a bar along the card. Two bars side by side = at the same time. */
function Marker({ side, current }: { side: Side; current: boolean }) {
  const dot = cn(
    'absolute size-2.5 rounded-full border bg-background transition-colors',
    current ? 'z-[2] border-red-500 bg-red-500' : 'z-[1] border-foreground/60',
  );
  if (side === 'centre') {
    return <span aria-hidden="true" className={cn(dot, 'max-md:-left-[29px] max-md:top-8 md:hidden')} />;
  }
  const left = side === 'left';
  return (
    <div aria-hidden="true">
      {/* Phone: one line on the left */}
      <span className={cn(dot, '-left-[29px] top-8 md:hidden')} />
      {/* Desktop: line in the middle, 32px from each card */}
      <span
        className={cn(
          'hidden md:block absolute inset-y-0 w-[3px] rounded-full bg-foreground/20',
          left ? '-right-[27px]' : '-left-[27px]',
        )}
      />
      <span className={cn('hidden md:block absolute top-1/2 h-px w-8 bg-foreground/20', left ? '-right-8' : '-left-8')} />
      <span className={cn(dot, 'hidden md:block top-1/2 -translate-y-1/2', left ? '-right-[37px]' : '-left-[37px]')} />
    </div>
  );
}
