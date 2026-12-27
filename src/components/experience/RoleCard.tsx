import { motion } from 'framer-motion';
import { Briefcase, ChevronDown, FlaskConical, Globe, GraduationCap } from 'lucide-react';
import type { Role, RoleKind } from '@/data/experience';
import { projects } from '@/data/projects';
import type { Project } from '@/types';
import { cn } from '@/lib/utils';

export type Side = 'left' | 'right' | 'centre';

const kinds: Record<RoleKind, { label: string; icon: typeof Briefcase }> = {
  education: { label: 'Education', icon: GraduationCap },
  research: { label: 'Research', icon: FlaskConical },
  industry: { label: 'Industry', icon: Briefcase },
  overseas: { label: 'Overseas', icon: Globe },
};

// Every picture in src/assets/experience, by file name (= role id, with -1/-2 or -light/-dark).
const photos = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('../../assets/experience/**/*.{jpg,jpeg,png,webp,svg,JPG,JPEG,PNG}', {
      eager: true,
      query: '?url',
      import: 'default',
    }),
  ).map(([path, url]) => [path.split('/').pop()!.replace(/\.\w+$/, ''), url]),
);

export interface RoleTile {
  slug: string;
  /** Left out for a project that is still in progress and has no page yet. */
  project?: Project;
}

/** The projects of a role, plus the shoe that is still in progress. */
export const projectsOf = (role: Role): RoleTile[] =>
  (role.projects ?? []).flatMap((slug) => {
    if (slug === 'shoe') return [{ slug }];
    const project = projects.find((p) => p.slug === slug);
    return project ? [{ slug, project }] : [];
  });

/** Company logo in greyscale, colour on hover, with its own version for dark mode. */
function Logo({ id, className }: { id: string; className?: string }) {
  const look = 'w-full grayscale transition-[filter] duration-700 group-hover:grayscale-0 group-data-[focused=true]:grayscale-0';
  return (
    <div className={cn('w-full', className)}>
      <img src={photos[`${id}-light`]} alt="" className={cn(look, 'dark:hidden')} />
      {/* Brighter while grey, or red letters would nearly disappear on black */}
      <img
        src={photos[`${id}-dark`] ?? photos[`${id}-light`]}
        alt=""
        className="w-full hidden dark:block [filter:grayscale(1)_brightness(2.5)] transition-[filter] duration-700 group-hover:[filter:grayscale(0)_brightness(1)] group-data-[focused=true]:[filter:grayscale(0)_brightness(1)]"
      />
    </div>
  );
}

/** Photo in greyscale, colour on hover. An icon stands in until there is a photo. */
function Photo({ role, mirrored, className }: { role: Role; mirrored?: boolean; className?: string }) {
  const Icon = kinds[role.kind].icon;
  const src = photos[role.id];
  const logo = photos[`${role.id}-light`];
  if (logo) {
    return (
      <div className={cn('grid place-items-center border-border px-4 lg:px-5', className, mirrored ? 'border-r md:border-r-0 md:border-l' : 'border-r')}>
        <Logo id={role.id} />
      </div>
    );
  }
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
  /** This is the copy at the top of the projects view, which starts out identical. */
  focused?: boolean;
  /** Set once that copy starts moving. */
  expanded?: boolean;
  onOpen?: (id: string) => void;
}

const canHover = window.matchMedia('(hover: hover)').matches;

function OpenButton({ role, onOpen }: { role: Role; onOpen?: (id: string) => void }) {
  if (!onOpen || !projectsOf(role).length) return null;
  return (
    <button
      type="button"
      data-open-role={role.id}
      onClick={() => onOpen(role.id)}
      aria-haspopup="dialog"
      aria-label={`${role.title}: show projects`}
      className="absolute inset-0 z-10 cursor-pointer rounded-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground"
    />
  );
}

function ProjectCount({ role, expanded }: { role: Role; expanded?: boolean }) {
  const count = projectsOf(role).length;
  if (!count) return null;
  return (
    <span className="mt-auto pt-1 flex items-center gap-1 text-xs text-muted-foreground">
      {count} {count === 1 ? 'project' : 'projects'}
      {projectsOf(role).every((t) => !t.project) && ' in progress'}
      <ChevronDown className={cn('size-3.5 transition-transform duration-500', expanded && 'rotate-180')} aria-hidden="true" />
    </span>
  );
}

/** What is inside a card. Used in the timeline and at the top of the projects view. */
export function RoleBody({ role, mirrored, periodOutside, focused, expanded, onOpen }: RoleBodyProps) {
  const clickable = projectsOf(role).length > 0;
  return (
    <div
      data-focused={focused && (canHover || expanded)}
      className={cn(
        'group relative flex-1 flex min-h-44 transition-colors',
        // Photos sit on the outside edge, so both halves mirror each other.
        mirrored && 'md:flex-row-reverse',
        clickable && !focused && 'hover:bg-accent/50',
      )}
    >
      <OpenButton role={role} onOpen={onOpen} />
      <Photo role={role} mirrored={mirrored} className="w-28 sm:w-40 md:w-28 lg:w-40 shrink-0" />
      <div className="flex-1 min-w-0 p-4 lg:p-5 flex flex-col gap-2">
        <p className="text-xs text-muted-foreground md:hidden">{kinds[role.kind].label}</p>
        <h3 className="text-base lg:text-lg font-light tracking-wide leading-snug">{role.title}</h3>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {role.organisation}
          <span
            className={cn(
              'block tabular-nums',
              periodOutside && 'md:inline transition-opacity duration-500',
              periodOutside && !expanded && 'md:opacity-0',
            )}
          >
            {periodOutside && <span className="max-md:hidden"> · </span>}
            {role.period}
          </span>
        </p>
        <p className="text-sm font-light text-muted-foreground leading-relaxed">{role.description}</p>
        {role.within && (
          <div className="relative z-20 my-1 pl-5">
            {/* Branch from the role to what was part of it */}
            <span aria-hidden="true" className="absolute left-0 -top-1 h-[calc(50%+0.25rem)] w-5 border-l border-b border-foreground/25" />
            <div data-role={role.within.id} className="flex border border-border rounded-sm overflow-hidden bg-background">
              <WithinBody role={role.within} onOpen={onOpen} />
            </div>
          </div>
        )}
        <ProjectCount role={role} expanded={expanded} />
      </div>
    </div>
  );
}

/** A role that was part of another one, such as the thesis within the master. */
export function WithinBody({ role, focused, expanded, onOpen }: RoleBodyProps) {
  return (
    <div
      data-focused={focused && (canHover || expanded)}
      className={cn('group relative flex-1 flex transition-colors', !focused && onOpen && 'hover:bg-accent/50')}
    >
      <OpenButton role={role} onOpen={onOpen} />
      <Photo role={role} className="w-20 lg:w-28 shrink-0 max-sm:hidden md:max-lg:hidden" />
      <div className="flex-1 min-w-0 px-4 py-3 flex flex-col gap-1">
        <h4 className="text-sm lg:text-base font-light tracking-wide leading-snug">{role.title}</h4>
        <p className="text-xs text-muted-foreground tabular-nums">
          {role.organisation} · {role.period}
        </p>
        <p className="text-xs font-light text-muted-foreground leading-relaxed">{role.description}</p>
        <ProjectCount role={role} expanded={expanded} />
      </div>
    </div>
  );
}

/** A card on the line itself: photo, logo, photo on top and the text centred below. */
function CentreBody({ role }: { role: Role }) {
  const pair = [photos[`${role.id}-1`], photos[`${role.id}-2`]].filter(Boolean);
  return (
    <div className="group flex-1">
      {pair.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-[2fr_1.4fr_2fr] gap-px bg-border border-b border-border">
          <div className="max-sm:order-last max-sm:col-span-2 sm:col-start-2 sm:row-start-1 grid place-items-center bg-background p-5">
            {photos[`${role.id}-light`] && <Logo id={role.id} className="max-w-44" />}
          </div>
          {pair.map((src, i) => (
            <div key={src} className={cn('overflow-hidden sm:row-start-1', i === 0 ? 'sm:col-start-1' : 'sm:col-start-3')}>
              <img
                src={src}
                alt=""
                loading="lazy"
                decoding="async"
                className="w-full aspect-[2/1] object-cover grayscale transition-[filter,scale] duration-700 group-hover:grayscale-0 group-hover:scale-105"
              />
            </div>
          ))}
        </div>
      )}
      <div className="p-4 lg:p-5 text-center space-y-1.5">
        <h3 className="text-base lg:text-lg font-light tracking-wide leading-snug">{role.title}</h3>
        <p className="text-xs text-muted-foreground tabular-nums">
          {role.organisation} · {role.period}
        </p>
        <p className="text-sm font-light text-muted-foreground">{role.description}</p>
      </div>
    </div>
  );
}

interface RoleCardProps {
  role: Role;
  side: Side;
  periodOutside?: boolean;
  /** Keep its own height next to a taller stack on the other side. */
  compact?: boolean;
  onOpen: (id: string) => void;
}

/** A card on the timeline, with its mark on the line. */
export function RoleCard({ role, side, periodOutside, compact, onOpen }: RoleCardProps) {
  return (
    <motion.div
      className="relative flex-1 flex flex-col justify-center"
      initial={{ opacity: 0, x: side === 'left' ? -32 : side === 'right' ? 32 : 0, y: side === 'centre' ? 24 : 0 }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.6, ease: [0.4, 0, 0.2, 1] }}
    >
      <Marker side={side} current={role.period.includes('present')} />
      <div
        data-role={role.id}
        className={cn('flex border border-border rounded-sm overflow-hidden bg-background', !compact && 'flex-1')}
      >
        {side === 'centre' ? (
          <CentreBody role={role} />
        ) : (
          <RoleBody role={role} mirrored={side === 'right'} periodOutside={periodOutside} onOpen={onOpen} />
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
