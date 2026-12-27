import { memo, useCallback, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion, MotionConfig, useScroll, useSpring } from 'framer-motion';
import { Briefcase, GraduationCap } from 'lucide-react';
import { projectsOf, RoleCard } from '@/components/experience/RoleCard';
import { RoleFocus } from '@/components/experience/RoleFocus';
import { SEOHead } from '@/components/seo/SEOHead';
import { timeline, type Role, type TimelineRow } from '@/data/experience';
import { cn } from '@/lib/utils';

/** With only one side in use, the dates balance the other side. */
const isSingle = (row: TimelineRow) => !row.centre && !(row.left && row.right);

// How each role that has projects looks on the timeline, so its card can slide out of it unchanged.
type Spot = { role: Role; mirrored?: boolean; periodOutside?: boolean; nested?: boolean };
const spots: Record<string, Spot> = {};
for (const row of timeline) {
  for (const role of [...(row.left ?? []), ...(row.right ?? []), ...(row.centre ? [row.centre] : [])]) {
    if (projectsOf(role).length) {
      spots[role.id] = { role, mirrored: row.right?.includes(role), periodOutside: isSingle(row) };
    }
    if (role.within && projectsOf(role.within).length) spots[role.within.id] = { role: role.within, nested: true };
  }
}

interface RowProps {
  row: TimelineRow;
  onOpen: (id: string) => void;
}

const Row = memo(function Row({ row, ...card }: RowProps) {
  if (row.centre) {
    return (
      <li className="md:max-w-3xl mx-auto">
        <RoleCard role={row.centre} side="centre" {...card} />
      </li>
    );
  }
  const column = (side: 'left' | 'right') =>
    row[side] ? (
      <div className="flex flex-col gap-6">
        {row[side]!.map((role) => (
          <RoleCard key={role.id} role={role} side={side} periodOutside={isSingle(row)} compact={row[side]!.length < (row[side === 'left' ? 'right' : 'left']?.length ?? 0)} {...card} />
        ))}
      </div>
    ) : (
      <p
        aria-hidden="true"
        className={cn(
          'hidden md:block self-center text-3xl lg:text-4xl font-light tracking-wide tabular-nums text-muted-foreground/60',
          side === 'left' && 'text-right',
        )}
      >
        {(row.left ?? row.right)![0].period}
      </p>
    );
  return (
    <li className="grid gap-6 md:grid-cols-2 md:gap-16">
      {column('left')}
      {column('right')}
    </li>
  );
});

export default function Experience() {
  const line = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: line, offset: ['start 75%', 'end 60%'] });
  const drawn = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  // The opened role lives in the browser history, so the back button closes it
  // and coming back from a project shows it again.
  const location = useLocation();
  const navigate = useNavigate();
  const roleId = (location.state as { role?: string } | null)?.role;
  const [shown, setShown] = useState<string>();

  const here = useRef(location);
  here.current = location;
  const open = useCallback((role: string) => navigate({ ...here.current }, { state: { role } }), [navigate]);
  const close = useCallback(() => navigate(-1), [navigate]);

  const arrived = useRef(false);
  useLayoutEffect(() => {
    // Back from a project page: first put the timeline where the card came from.
    if (roleId && !arrived.current) {
      document.querySelector(`[data-role="${roleId}"]`)?.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
    arrived.current = true;
    if (roleId && spots[roleId]) setShown(roleId);
  }, [roleId]);

  return (
    <MotionConfig reducedMotion="user">
      <SEOHead
        title="Experience"
        description="Education, research, and professional engineering experience of Josh van 't Sant."
      />

      <div className="min-h-screen border-t border-border">
        <section className="py-20 md:py-28 px-4 md:px-8">
          <div className="max-w-7xl mx-auto">
            <div className="mb-10 md:mb-16 flex flex-col md:flex-row md:items-end md:justify-between gap-3">
              <h2 className="text-4xl md:text-5xl font-light tracking-wide">Experience</h2>
              <p className="text-base text-muted-foreground font-light tracking-wide max-w-xl md:text-right">
                Education, research, and professional work, newest first. Select a role to see the
                projects behind it.
              </p>
            </div>

            <div className="hidden md:grid grid-cols-2 gap-16 mb-12">
              <h3 className="flex items-center justify-center gap-3 text-2xl lg:text-3xl font-light tracking-wide">
                <GraduationCap className="size-6 text-foreground/60" strokeWidth={1.5} aria-hidden="true" />
                Education &amp; Research
              </h3>
              <h3 className="flex items-center justify-center gap-3 text-2xl lg:text-3xl font-light tracking-wide">
                <Briefcase className="size-6 text-foreground/60" strokeWidth={1.5} aria-hidden="true" />
                Industry
              </h3>
            </div>

            <div ref={line} className="relative max-md:pl-6">
              {/* The line, drawn in while scrolling */}
              <div aria-hidden="true" className="absolute inset-y-0 left-0 md:left-1/2 w-px md:-translate-x-1/2 bg-border">
                <motion.div className="size-full origin-top bg-foreground/50" style={{ scaleY: drawn }} />
              </div>
              <ol className="relative space-y-6 md:space-y-10">
                {timeline.map((row, i) => (
                  <Row key={i} row={row} onOpen={open} />
                ))}
              </ol>
            </div>
          </div>
        </section>
      </div>

      {shown && (
        <RoleFocus
          key={shown}
          {...spots[shown]}
          closing={!roleId}
          onClose={close}
          onClosed={() => setShown(undefined)}
        />
      )}
    </MotionConfig>
  );
}
