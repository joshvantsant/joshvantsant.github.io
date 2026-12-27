import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import { DrawingImage } from '@/components/portfolio/DrawingImage';
import { SEOHead } from '@/components/seo/SEOHead';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { projects } from '@/data/projects';

interface Publication {
  title: string;
  /** In the order of the paper. */
  authors: string[];
  type: string;
  venue: string;
  year: string;
  description: string;
  link: string;
  linkLabel: string;
  /** Slug from projects.ts: shows that project's drawing next to the paper. */
  project?: string;
}

// Newest first
const publications: Publication[] = [
  {
    title: 'SMA-Based Actuation for Soft Robotic Grippers in Space Applications',
    authors: ['F. Ruiz Vincueria', "J. van 't Sant", 'S. Hamaza'],
    type: 'Journal article',
    venue: 'IEEE Robotics and Automation Letters, vol. 11, no. 12',
    year: '2026',
    description:
      'Soft grippers for space need actuators that are light and frugal with power. This paper tests tendons made from shape memory alloy in vacuum, where less heat is lost to the surroundings: they heat up faster and use less energy, at the cost of cooling down more slowly.',
    link: 'https://ieeexplore.ieee.org/document/11740142',
    linkLabel: 'Read on IEEE Xplore',
    project: 'soft-space-gripper',
  },
  {
    title: 'The design of a compliant horizontal clutch and braking system for chronographs',
    authors: ["J.W. van 't Sant"],
    type: 'MSc thesis',
    venue: 'TU Delft',
    year: '2024',
    description:
      'Design, modelling and evaluation of a compliant bi-state switching mechanism, made to be fabricated from a silicon wafer and integrated with the clutch and brake of a mechanical chronograph. Validated with a pseudo-rigid body model and a finite element model, and demonstrated with a scaled PETG prototype.',
    link: 'https://repository.tudelft.nl/record/uuid:541e0440-0b79-45f1-97a7-a98760d9bc15',
    linkLabel: 'View in the TU Delft repository',
    project: 'compliant-chronograph',
  },
];

const isMe = (author: string) => author.includes("van 't Sant");

export default function Publications() {
  return (
    <>
      <SEOHead title="Publications" description="Research publications and thesis work by Josh van 't Sant." />

      <section className="border-t border-border py-20 md:py-28 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-10 md:mb-16 flex flex-col md:flex-row md:items-end md:justify-between gap-3">
            <h2 className="text-4xl md:text-5xl font-light tracking-wide">Publications</h2>
            <p className="text-base text-muted-foreground font-light tracking-wide max-w-xl md:text-right">
              Research output and academic contributions in soft robotics and compliant mechanisms.
            </p>
          </div>

          <ol className="space-y-6 md:space-y-10">
            {publications.map((pub) => {
              const project = projects.find((p) => p.slug === pub.project);
              return (
                <li key={pub.link}>
                  <ScrollReveal>
                    <article className="grid md:grid-cols-[2fr_3fr] border border-border rounded-sm overflow-hidden">
                      {project?.drawing ? (
                        <Link
                          to={`/project/${project.slug}`}
                          aria-label={`Project: ${project.title}`}
                          className="group relative flex items-center overflow-hidden border-b md:border-b-0 md:border-r border-border bg-background focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-foreground"
                        >
                          <DrawingImage
                            src={project.drawing}
                            alt=""
                            loading="lazy"
                            decoding="async"
                            className="w-full aspect-[3/2] object-contain bg-background dark:invert dark:hue-rotate-180 dark:bg-foreground transition-transform duration-700 group-hover:scale-[1.03]"
                          />
                        </Link>
                      ) : (
                        <div className="hidden md:grid place-items-center bg-muted">
                          <BookOpen className="size-8 text-muted-foreground/50" strokeWidth={1} aria-hidden="true" />
                        </div>
                      )}

                      <div className="flex flex-col p-5 md:p-8 lg:p-10">
                        <p className="flex items-baseline justify-between gap-4 text-sm font-light text-muted-foreground">
                          {pub.type}
                          <span className="text-2xl lg:text-3xl tracking-wide tabular-nums text-muted-foreground/60">
                            {pub.year}
                          </span>
                        </p>
                        <h3 className="mt-3 text-xl lg:text-2xl font-light tracking-wide leading-snug text-balance">
                          {pub.title}
                        </h3>
                        <p className="mt-3 text-sm font-light text-muted-foreground">
                          {pub.authors.map((author, i) => (
                            <span key={author} className={isMe(author) ? 'text-foreground' : undefined}>
                              {author}
                              {i < pub.authors.length - 1 && ', '}
                            </span>
                          ))}
                        </p>
                        <p className="mt-1 text-sm font-light text-muted-foreground">{pub.venue}</p>
                        <p className="mt-5 mb-6 text-sm font-light text-muted-foreground leading-relaxed">
                          {pub.description}
                        </p>
                        <a
                          href={pub.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-auto self-start inline-flex items-center gap-1.5 border-b border-foreground/30 pb-0.5 text-sm font-light transition-colors hover:border-foreground"
                        >
                          {pub.linkLabel}
                          <ArrowUpRight className="size-4" strokeWidth={1.5} aria-hidden="true" />
                        </a>
                      </div>
                    </article>
                  </ScrollReveal>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
    </>
  );
}
