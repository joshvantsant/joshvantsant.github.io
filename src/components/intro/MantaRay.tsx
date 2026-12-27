import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { drawManta } from './manta';

interface MantaRayProps {
  className?: string;
  /** Swim only while true, and hold still otherwise. Left out, it swims whenever it is in view. */
  playing?: boolean;
}

/** The lattice manta ray as a live canvas (3:2). Stops when off screen; still when reduced motion is on. */
export function MantaRay({ className, playing }: MantaRayProps) {
  const clock = useRef(0.6);
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, k = 1, last = 0;

    const size = () => {
      const w = Math.min(Math.max(canvas.offsetWidth, 1) * Math.min(window.devicePixelRatio || 1, 2), 1800);
      canvas.width = Math.round(w);
      canvas.height = Math.round((w * 2) / 3);
      k = canvas.width / 900;
      frame(performance.now());
    };
    // Shared page clock, so the ray in the intro and the one in its tile are always in step.
    const frame = (now: number) => {
      ctx.setTransform(k, 0, 0, k, 0, 0);
      const time = still ? 0.6 : playing === undefined ? now / 1000 : clock.current;
      drawManta(ctx, time, document.documentElement.classList.contains('dark'));
    };
    const loop = (now: number) => {
      if (last) clock.current += Math.min(now - last, 50) / 1000;
      last = now;
      frame(now);
      raf = requestAnimationFrame(loop);
    };

    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      last = 0;
      if (e.isIntersecting && !still && playing !== false) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);
    const theme = new MutationObserver(() => frame(performance.now()));
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); theme.disconnect(); };
  }, [playing]);

  return <canvas ref={ref} aria-hidden="true" className={cn('block w-full h-full', className)} />;
}
