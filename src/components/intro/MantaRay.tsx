import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';
import { drawManta } from './manta';

/** The lattice manta ray as a live canvas (3:2). Stops when off screen; still when reduced motion is on. */
export function MantaRay({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, k = 1;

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
      drawManta(ctx, still ? 0.6 : now / 1000, document.documentElement.classList.contains('dark'));
    };
    const loop = (now: number) => { frame(now); raf = requestAnimationFrame(loop); };

    const ro = new ResizeObserver(size);
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf);
      if (e.isIntersecting && !still) raf = requestAnimationFrame(loop);
    });
    io.observe(canvas);
    const theme = new MutationObserver(() => frame(performance.now()));
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); theme.disconnect(); };
  }, []);

  return <canvas ref={ref} aria-hidden="true" className={cn('block w-full h-full', className)} />;
}
