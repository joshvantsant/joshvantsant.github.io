import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

const look = 'absolute inset-0 w-full h-full object-cover mix-blend-multiply dark:invert dark:mix-blend-screen';

/**
 * A runner's step in a see-through shoe with a lattice midsole, from heel strike to toe-off: a film in public/intro, black
 * on white. The blending drops its white background, and dark mode turns it into white on dark.
 * Still until `playing`: the film starts and ends on exactly the picture shown.
 */
export function SteppingShoe({ playing }: { playing: boolean }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current!;
    if (playing && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      video.muted = true;
      video.currentTime = 0;
      video.play().catch(() => {});
      return;
    }
    // Stop once the still picture has faded back in
    const timer = setTimeout(() => video.pause(), 450);
    return () => clearTimeout(timer);
  }, [playing]);

  return (
    <div className="relative isolate w-full h-full bg-muted" aria-hidden="true">
      <video
        ref={ref}
        src="/intro/shoe.mp4"
        muted
        loop
        playsInline
        preload="metadata"
        className={cn(look, 'transition-opacity duration-300', playing ? 'opacity-100' : 'opacity-0')}
      />
      <img
        src="/intro/shoe.webp"
        alt=""
        className={cn(look, 'transition-opacity duration-300', playing ? 'opacity-0' : 'opacity-100')}
      />
    </div>
  );
}
