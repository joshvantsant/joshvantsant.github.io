import { memo, useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Intro } from '@/components/intro/Intro';
import { IntroContext, IntroPhase, shouldPlayIntro } from '@/lib/intro';
import HomeSection from './Home';
import PortfolioSection from './Portfolio';
import Experience from './Experience';
import PublicationsSection from './Publications';
import AboutConnectSection from './AboutConnect';

// Opening a role changes the address state; only Experience needs to know.
const Home = memo(HomeSection);
const Portfolio = memo(PortfolioSection);
const Publications = memo(PublicationsSection);
const AboutConnect = memo(AboutConnectSection);

/**
 * Single-page layout — all sections stacked vertically.
 * Nav links use href="#<id>" to scroll to each section.
 * If the URL already has a hash on load (e.g. /#projects), we scroll there.
 *
 * Section IDs:
 *   #home         → full-screen name (phones only)
 *   #projects     → portfolio grid
 *   #experience   → work & education timeline
 *   #publications → papers / reports
 *   #connect      → about me + contact
 *
 * The opening animation plays once per visit on top of this page.
 */
export default function SinglePage() {
  const location = useLocation();
  const [phase, setPhase] = useState<IntroPhase>(() => (shouldPlayIntro() ? 'playing' : 'done'));
  const [showIntro] = useState(phase === 'playing');
  const land = useCallback(() => setPhase('landing'), []);
  const finish = useCallback(() => setPhase('done'), []);

  useEffect(() => {
    const hash = window.location.hash.slice(1); // strip the leading '#'
    // Coming back to an opened role: the experience section finds its own place
    if (hash && !location.state?.role) {
      // Small delay lets React finish rendering before we try to scroll
      const timer = setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth' });
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [location.hash]);

  return (
    <IntroContext.Provider value={phase}>
      {showIntro && phase !== 'done' && <Intro onLand={land} onDone={finish} />}

      <section id="home" aria-label="Introduction">
        <Home />
      </section>

      <section id="projects" aria-label="Projects">
        <Portfolio />
      </section>

      <section id="experience" aria-label="Experience">
        <Experience />
      </section>

      <section id="publications" aria-label="Publications">
        <Publications />
      </section>

      <section id="connect" aria-label="About and contact">
        <AboutConnect />
      </section>
    </IntroContext.Provider>
  );
}
