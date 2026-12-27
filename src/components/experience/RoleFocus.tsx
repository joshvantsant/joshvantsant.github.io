import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { ProjectCard } from '@/components/portfolio/ProjectCard';
import { ShoeCard } from '@/components/portfolio/UpcomingCard';
import type { Role } from '@/data/experience';
import { cn } from '@/lib/utils';
import { projectsOf, RoleBody, WithinBody } from './RoleCard';

/*
 * Smoothness: everything that moves here only changes transform and opacity, through the
 * browser's own animations. Those run on the graphics card, so they keep going evenly even
 * when the page is busy. Nothing changes size or loads until the movement is over.
 */
const EASE = 'cubic-bezier(0.5, 0, 0.1, 1)';
const UP = 900;
const BACK = 750;
const STAGGER = 45;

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

interface Place {
  left: number;
  top: number;
  width: number;
}

const placeOf = (id: string) => document.querySelector<HTMLElement>(`#experience [data-role="${id}"]`);
const tileOf = (slug: string) => document.querySelector<HTMLElement>(`#projects [data-project="${slug}"]`);

/** Where a tile lives in the projects grid, at most just out of view so it doesn't race in from far away. */
function homeOf(slug: string): Place | undefined {
  const box = tileOf(slug)?.getBoundingClientRect();
  if (!box) return undefined;
  const { left, top, width, height } = box;
  return { left, width, top: Math.min(Math.max(top, -height - 60), window.innerHeight + 60) };
}

/** The transform that puts an element, now lying at `at`, on top of `place`. */
const onto = (place: Place, at: Place) =>
  `translate3d(${place.left - at.left}px, ${place.top - at.top}px, 0) scale(${place.width / at.width})`;

/** Position without the transform of a running animation. */
function restingPlace(el: HTMLElement): Place {
  const { left, top, width } = el.getBoundingClientRect();
  const m = new DOMMatrix(getComputedStyle(el).transform);
  return { left: left - m.e, top: top - m.f, width: width / m.a };
}

/**
 * One role on its own: the card slides from the timeline to the top, the rest fades away
 * and its projects glide in from the projects section. The page itself never moves underneath.
 */
export function RoleFocus({ role, mirrored, periodOutside, nested, closing, onClose, onClosed }: RoleFocusProps) {
  const veil = useRef<HTMLDivElement>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLDivElement>(null);
  const cross = useRef<HTMLButtonElement>(null);
  const tiles = useRef<(HTMLDivElement | null)[]>([]);
  const [size] = useState(() => placeOf(role.id)?.getBoundingClientRect());
  const [open, setOpen] = useState(false);
  const [landed, setLanded] = useState(false);
  // Tiles that appear under a resting mouse stay drawings until it moves. Touch screens need no wait.
  const [awake, setAwake] = useState(() => !window.matchMedia('(hover: hover)').matches);
  const items = projectsOf(role);
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const time = (ms: number) => (still ? 0 : ms);

  // Up
  useLayoutEffect(() => {
    const origin = placeOf(role.id);
    const homes = items.map((p) => tileOf(p.slug));
    const at = card.current!.getBoundingClientRect();
    const from = origin?.getBoundingClientRect();
    const slides: [HTMLElement, Place | undefined, Place, number][] = items.map((p, i) => [
      tiles.current[i]!,
      homeOf(p.slug),
      tiles.current[i]!.getBoundingClientRect(),
      // The furthest tile leaves first, so they don't cross.
      (items.length - 1 - i) * STAGGER,
    ]);

    origin?.toggleAttribute('data-away', true);
    homes.forEach((h) => h?.toggleAttribute('data-away', true));

    const fade = { duration: time(450), easing: 'ease-out', fill: 'both' } as const;
    veil.current!.animate({ opacity: [0, 1] }, fade);
    cross.current!.animate({ opacity: [0, 1] }, fade);
    if (from) {
      card.current!.animate({ transform: [onto(from, at), 'none'] }, { duration: time(UP), easing: EASE, fill: 'both' });
    }
    line.current!.animate(
      { transform: ['scaleY(0)', 'scaleY(1)'] },
      { duration: time(350), delay: time(UP - 150), easing: 'ease-out', fill: 'both' },
    );
    setOpen(true);

    // The tiles wait out of view until their drawings are ready to be shown.
    const flights = slides.map(([el, home, place]) => {
      const a = el.animate({ transform: [home ? onto(home, place) : 'none', 'none'] }, { duration: time(UP), easing: EASE, fill: 'both' });
      a.pause();
      return a;
    });
    let gone = false;
    const drawings = slides.map(([el]) => el.querySelector('img')?.decode().catch(() => {}));
    Promise.race([Promise.all(drawings), new Promise((r) => setTimeout(r, 400))]).then(() => {
      if (gone) return;
      flights.forEach((a, i) => {
        a.effect!.updateTiming({ delay: time(80 + slides[i][3]) });
        if (a.playState === 'paused') a.play();
      });
      Promise.all(flights.map((a) => a.finished)).then(() => !gone && setLanded(true), () => {});
    });
    return () => {
      gone = true;
      origin?.removeAttribute('data-away');
      homes.forEach((h) => h?.removeAttribute('data-away'));
    };
    // Only when it appears
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // And back
  useLayoutEffect(() => {
    if (!closing) return;
    setOpen(false);
    const moving = [card.current!, ...tiles.current.filter((t) => t !== null)];
    const goals = [placeOf(role.id)?.getBoundingClientRect(), ...items.map((p) => homeOf(p.slug))];
    // Read everything first, then start everything.
    const plan = moving.map((el, i) => {
      const goal = goals[i];
      return [el, getComputedStyle(el).transform, goal ? onto(goal, restingPlace(el)) : 'none'] as const;
    });
    const shade = Number(getComputedStyle(veil.current!).opacity);
    const options = { duration: time(BACK), easing: EASE, fill: 'both' } as const;
    const running = plan.map(([el, now, goal]) => {
      const old = el.getAnimations();
      const a = el.animate({ transform: [now, goal] }, options);
      old.forEach((o) => o.cancel());
      return a;
    });
    line.current!.getAnimations().forEach((a) => a.cancel());
    line.current!.animate({ opacity: [1, 0] }, { duration: time(120), fill: 'both' });
    const fade = { duration: time(BACK - 250), delay: time(200), easing: 'ease-in-out', fill: 'both' } as const;
    veil.current!.animate({ opacity: [shade, 0] }, fade);
    cross.current!.animate({ opacity: [shade, 0] }, { ...fade, delay: 0 });
    let gone = false;
    Promise.all(running.map((a) => a.finished)).then(() => !gone && onClosed(), () => {});
    return () => {
      gone = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closing]);

  // Once it stands still, the page behind is out of reach for the keyboard too.
  useEffect(() => {
    if (!landed) return;
    const root = document.getElementById('root')!;
    root.inert = true;
    return () => {
      root.inert = false;
    };
  }, [landed]);
  // Declared after that, so focus returns when the page can take it again.
  useEffect(() => {
    scroller.current?.focus({ preventScroll: true });
    return () => document.querySelector<HTMLElement>(`[data-open-role="${role.id}"]`)?.focus({ preventScroll: true });
  }, [role.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !closing && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, closing]);

  const Body = nested ? WithinBody : RoleBody;
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${role.title}: projects`}
      className={cn('fixed inset-0 z-[60]', closing && 'pointer-events-none')}
    >
      <div ref={veil} className="absolute inset-0 bg-background will-change-[opacity]" />

      {/* A tap anywhere but on a project goes back to the timeline */}
      <div
        ref={scroller}
        tabIndex={-1}
        className="absolute inset-0 overflow-y-auto overflow-x-hidden overscroll-contain cursor-pointer outline-none [scrollbar-width:none]"
        onPointerMove={(e) => landed && !awake && (e.movementX || e.movementY) && setAwake(true)}
        onPointerDown={() => landed && setAwake(true)}
        onClick={(e) => !(e.target as Element).closest('a, button, [data-in-progress]') && onClose()}
      >
        {/* Always a pixel taller than the screen, so scrolling never reaches the page behind */}
        <div className="min-h-[calc(100%+1px)] max-w-7xl mx-auto px-6 md:px-8 pt-20 md:pt-24 pb-16">
          <div
            ref={card}
            style={{ width: size?.width ?? '100%', minHeight: size?.height }}
            className="relative z-10 mx-auto flex border border-border rounded-sm overflow-hidden bg-background origin-top-left will-change-transform"
          >
            <Body role={role} mirrored={mirrored} periodOutside={periodOutside} focused expanded={open} />
          </div>

          {/* The timeline's line carries on to the projects */}
          <div ref={line} aria-hidden="true" className="mx-auto h-10 w-px bg-foreground/40 origin-top" />

          <div className={cn('flex flex-wrap justify-center gap-6', !awake && 'pointer-events-none')}>
            {items.map(({ slug, project }, i) => (
              <div
                key={slug}
                ref={(el) => {
                  tiles.current[i] = el;
                }}
                className={cn(
                  'w-full origin-top-left will-change-transform',
                  items.length === 1 && 'max-w-xl',
                  items.length === 2 && 'md:w-[calc(50%-0.75rem)] md:max-w-xl',
                  items.length > 2 && 'sm:w-[calc(50%-0.75rem)] lg:w-[calc((100%-3rem)/3)]',
                )}
              >
                {project ? <ProjectCard project={project} aspectRatio="landscape" still bare={!landed} /> : <ShoeCard />}
              </div>
            ))}
          </div>
        </div>
      </div>

      <button
        ref={cross}
        type="button"
        onClick={onClose}
        aria-label="Back to the timeline"
        className="absolute right-5 top-5 md:right-8 md:top-6 z-20 grid size-10 place-items-center rounded-full border border-border bg-background text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
      >
        <X className="size-4" strokeWidth={1.5} />
      </button>
    </div>,
    document.body,
  );
}
