import { createContext } from 'react';

/**
 * playing → the overlay covers the page
 * landing → everything morphs to its place on the page while the other projects fade in
 * done    → normal page
 */
export type IntroPhase = 'playing' | 'landing' | 'done';

export const IntroContext = createContext<IntroPhase>('done');

const KEY = 'intro-seen';

export const markIntroSeen = () => {
  try { sessionStorage.setItem(KEY, '1'); } catch { /* storage blocked: the intro simply plays again */ }
};

/** Once per visit, on tablet/desktop widths, unless reduced motion is on or the link points at a section. */
export function shouldPlayIntro(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.location.hash) return false;
  if (!window.matchMedia('(min-width: 768px)').matches) return false;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try { return !sessionStorage.getItem(KEY); } catch { return true; }
}
