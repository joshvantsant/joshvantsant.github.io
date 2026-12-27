import { useContext } from 'react';
import type { Project } from '@/types';
import { introActs } from '@/data/intro';
import { IntroContext } from '@/lib/intro';
import { ProjectCard } from './ProjectCard';
import { ShoeCard, UpcomingCard } from './UpcomingCard';

interface PortfolioGridProps {
  projects: Project[];
}

/**
 * Portfolio grid: 3 columns desktop, 2 tablet, 1 mobile.
 * The first row holds the three drawings from the opening animation.
 */
export function PortfolioGrid({ projects }: PortfolioGridProps) {
  const phase = useContext(IntroContext);

  // First row, in the order of the opening animation. Anything not found in projects.ts is left out.
  const featured = introActs.flatMap(({ slug }) => {
    if (slug === 'upcoming') return [{ slug, node: <UpcomingCard /> }];
    const project = projects.find((p) => p.slug === slug);
    return project ? [{ slug, node: <ProjectCard project={project} aspectRatio="landscape" showCategory /> }] : [];
  });
  // Then the projects in progress (the manta ray unless the opening shows it), and everything else.
  const rest = projects.filter((p) => !introActs.some((a) => a.slug === p.slug));
  const others = [
    { key: 'shoe', slug: 'shoe', node: <ShoeCard /> },
    ...(introActs.some((a) => a.slug === 'upcoming') ? [] : [{ key: 'upcoming', slug: 'upcoming', node: <UpcomingCard /> }]),
    ...rest.map((project, i) => ({
      key: project.id,
      slug: project.slug,
      node: <ProjectCard project={project} aspectRatio="landscape" showCategory index={i + 5} />,
    })),
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 md:gap-8">
      {/* The flying tiles stand in for the first row until they land. */}
      {featured.map(({ slug, node }) => (
        <div
          key={slug}
          data-intro-tile={slug}
          data-project={slug}
          style={{ visibility: phase === 'done' ? 'visible' : 'hidden' }}
        >
          {node}
        </div>
      ))}
      {others.map(({ key, slug, node }, i) => (
        <div
          key={key}
          data-project={slug}
          className="transition-[opacity,transform] duration-1000 ease-out"
          style={{
            opacity: phase === 'playing' ? 0 : 1,
            transform: phase === 'playing' ? 'translateY(24px) scale(.97)' : 'none',
            transitionDelay: phase === 'landing' ? `${350 + i * 50}ms` : '0ms',
          }}
        >
          {node}
        </div>
      ))}
    </div>
  );
}
