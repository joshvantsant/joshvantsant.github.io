import { projects } from '@/data/projects';
import { PortfolioGrid } from '@/components/portfolio/PortfolioGrid';

/**
 * Projects section. On desktop this is the top of the page, so the heading is
 * compact and the first row of drawings is visible straight away.
 */
export default function Portfolio() {
  return (
    <div className="min-h-screen pt-16 md:pt-28 pb-16 md:pb-24 px-4 md:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 md:mb-10 flex flex-col md:flex-row md:items-end md:justify-between gap-3">
          <h2 className="text-4xl md:text-5xl font-light tracking-wide">Projects</h2>
          <p className="text-base text-muted-foreground font-light tracking-wide max-w-xl md:text-right">
            A collection of engineering and research work spanning academic study, industry work,
            and independent projects.
          </p>
        </div>
        <PortfolioGrid projects={projects} />
      </div>
    </div>
  );
}
