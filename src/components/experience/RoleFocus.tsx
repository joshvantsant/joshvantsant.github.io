import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { animate, motion, useMotionValue, useReducedMotion } from 'framer-motion';
import { X } from 'lucide-react';
import { ProjectCard } from '@/components/portfolio/ProjectCard';
import type { Role } from '@/data/experience';
import type { Project } from '@/types';
import { cn } from '@/lib/utils';
import { projectsOf, RoleBody } from './RoleCard';

const ease = [0.4, 0, 0.2, 1] as const;

interface RoleFocusProps {
  role: Role;
  mirrored?: boolean;
  periodOutside?: boolean;
  nested?: boolean;
  /** Slides the card back; onClosed is called when it has landed. */
  closing: boolean;
  onClose: () => void;
  onClosed: () => void;
}

const placeOf = (id: string) => document.querySelector<HTMLElement>(`#experience [data-role="${id}"]`);

/** Where a tile lives in the projects grid, at most just out of view so it doesn't race in from far away. */
function homeOf(slug: string) {
  const el = document.querySelector<HTMLElement>(`#projects [data-project="${slug}"]`);
  if (!el) return null;
  const { left, top, width, height } = el.getBoundingClientRect();
  return { el, left, width, top: Math.min(Math.max(top, -height - 60), window.innerHeight + 60) };
}

interface VisitingTileProps {
  project: Project;
  order: number;
  closing: boolean;
  className?: string;
}

/** A project tile that glides over from its place in the projects grid, and back when closing. */
function VisitingTile({ project, order, closing, className }: VisitingTileProps) {
  const reduced = useReducedMotion();
  const tile = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const scale = useMotionValue(1);

  useLayoutEffect(() => {
    const home = homeOf(project.slug);
    if (!home) return;
    const here = tile.current!.getBoundingClientRect();
    x.jump(home.left - here.left);
    y.jump(home.top - here.top);
    scale.jump(home.width / here.width);
    home.el.toggleAttribute('data-away', true);
    const move = { duration: reduced ? 0 : 0.8, delay: reduced ? 0 : 0.15 + order * 0.06, ease: [0.22, 1, 0.36, 1] as const };
    const running = [animate(x, 0, move), animate(y, 0, move), animate(scale, 1, move)];
    return () => {
      running.forEach((r) => r.stop());
      home.el.removeAttribute('data-away');
    };
    // Only when it appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const home = closing && homeOf(project.slug);
    if (!home) return;
    const now = tile.current!.getBoundingClientRect();
    const move = { duration: reduced ? 0 : 0.55, ease };
    animate(x, x.get() + home.left - now.left, move);
    animate(y, y.get() + home.top - now.top, move);
    animate(scale, (scale.get() * home.width) / now.width, move);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing]);

  return (
    <motion.div ref={tile} className={className} style={{ x, y, scale, transformOrigin: '0 0' }}>
      <ProjectCard project={project} aspectRatio="landscape" still />
    </motion.div>
  );
}

/**
 * One role on its own: the card slides from the timeline to the top, the rest fades away
 * and its projects glide in from the projects section. The page itself never moves underneath.
 */
export function RoleFocus({ role, mirrored, periodOutside, nested, closing, onClose, onClosed }: RoleFocusProps) {
  const reduced = useReducedMotion();
  const card = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const [start] = useState(() => placeOf(role.id)?.getBoundingClientRect());
  const [open, setOpen] = useState(false);
  // Tiles that appear under a resting mouse stay drawings until it moves.
  const [awake, setAwake] = useState(() => !window.matchMedia('(hover: hover)').matches);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const minHeight = useMotionValue(start?.height ?? 0);
  const veil = useMotionValue(0);
  const items = projectsOf(role);

  // Up
  useLayoutEffect(() => {
    const now = card.current!.getBoundingClientRect();
    if (start) {
      x.jump(start.left - now.left);
      y.jump(start.top - now.top);
    }
    const move = { duration: reduced ? 0 : 0.6, ease };
    const running = [animate(x, 0, move), animate(y, 0, move), animate(minHeight, 0, move), animate(veil, 1, { ...move, duration: reduced ? 0 : 0.4 })];
    const frame = requestAnimationFrame(() => setOpen(true));
    return () => {
      cancelAnimationFrame(frame);
      running.forEach((r) => r.stop());
    };
    // Only when it appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // And back
  useEffect(() => {
    if (!closing) return;
    setOpen(false);
    const to = placeOf(role.id)?.getBoundingClientRect();
    const now = card.current!.getBoundingClientRect();
    const move = { duration: reduced ? 0 : 0.6, ease };
    const running = [
      animate(x, to ? x.get() + to.left - now.left : 0, move),
      animate(y, to ? y.get() + to.top - now.top : 0, move),
      animate(minHeight, to?.height ?? 0, move),
      animate(veil, 0, { ...move, delay: reduced ? 0 : 0.15, duration: reduced ? 0 : 0.4 }),
    ];
    let cancelled = false;
    Promise.all(running).then(() => !cancelled && onClosed());
    return () => {
      cancelled = true;
      running.forEach((r) => r.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing]);

  // While open, the page behind neither scrolls nor takes focus.
  useEffect(() => {
    const root = document.getElementById('root')!;
    const { style } = document.documentElement;
    const scrollbar = window.innerWidth - document.documentElement.clientWidth;
    root.inert = true;
    style.overflow = 'hidden';
    if (scrollbar) document.body.style.paddingRight = `${scrollbar}px`;
    closeButton.current?.focus({ preventScroll: true });
    return () => {
      root.inert = false;
      style.overflow = '';
      document.body.style.paddingRight = '';
      document.querySelector<HTMLElement>(`[data-open-role="${role.id}"]`)?.focus({ preventScroll: true });
    };
  }, [role.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${role.title}: projects`}
      className={cn('fixed inset-0 z-[60]', closing && 'pointer-events-none')}
    >
      <motion.div className="absolute inset-0 bg-background" style={{ opacity: veil }} />

      {/* A tap anywhere but on a project goes back to the timeline */}
      <div
        className="absolute inset-0 overflow-y-auto overflow-x-hidden overscroll-contain cursor-pointer"
        onPointerMove={(e) => open && (e.movementX || e.movementY) && setAwake(true)}
        onClick={(e) => !(e.target as Element).closest('a, button') && onClose()}
      >
        <div className="max-w-7xl mx-auto px-6 md:px-8 pt-20 md:pt-24 pb-16">
          <motion.div
            ref={card}
            style={{ x, y, minHeight, width: start?.width ?? '100%' }}
            className="relative z-10 mx-auto max-w-full flex flex-col rounded-sm overflow-hidden bg-background outline outline-border"
          >
            <RoleBody
              role={role}
              mirrored={mirrored}
              periodOutside={periodOutside}
              nested={nested}
              focused
              expanded={open}
            />
          </motion.div>

          {/* The timeline's line carries on to the projects */}
          <motion.div
            aria-hidden="true"
            className="mx-auto h-10 w-px bg-foreground/40 origin-top"
            initial={{ scaleY: 0 }}
            animate={{ scaleY: open ? 1 : 0 }}
            transition={{ duration: reduced ? 0 : open ? 0.35 : 0.15, delay: open && !reduced ? 0.7 : 0, ease }}
          />
          <div className={cn('flex flex-wrap justify-center gap-6', !awake && 'pointer-events-none')}>
            {items.map((project, i) => (
              <VisitingTile
                key={project.id}
                project={project}
                // The furthest tile leaves first, so they don't cross.
                order={items.length - 1 - i}
                closing={closing}
                className={cn(
                  'w-full',
                  items.length === 1 && 'max-w-xl',
                  items.length === 2 && 'md:w-[calc(50%-0.75rem)] md:max-w-xl',
                  items.length > 2 && 'sm:w-[calc(50%-0.75rem)] lg:w-[calc((100%-3rem)/3)]',
                )}
              />
            ))}
          </div>
        </div>
      </div>

      <motion.button
        ref={closeButton}
        type="button"
        onClick={onClose}
        style={{ opacity: veil }}
        aria-label="Back to the timeline"
        className="absolute right-5 top-5 md:right-8 md:top-6 z-20 grid size-10 place-items-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
      >
        <X className="size-4" strokeWidth={1.5} />
      </motion.button>
    </div>,
    document.body,
  );
}
