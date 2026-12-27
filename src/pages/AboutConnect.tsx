import { ArrowUpRight, Briefcase, Building2, GraduationCap, Linkedin, Mail, MapPin } from 'lucide-react';
import { photographerInfo } from '@/data/photographer';
import { HighlightsCarousel } from '@/components/portfolio/HighlightsCarousel';
import { ScrollReveal } from '@/components/ui/ScrollReveal';
import { SEOHead } from '@/components/seo/SEOHead';

const stats = [
  { icon: GraduationCap, value: 'MSc in Mechanical Engineering', label: 'TU Delft' },
  { icon: Building2,     value: 'TU Delft',                      label: 'Researcher, Industrial Design Engineering' },
  { icon: MapPin,        value: 'NZ → NL',                       label: 'Canterbury to Delft' },
  { icon: Briefcase,     value: '5+',                            label: 'Years of Industry Experience' },
];

const links = [
  { title: 'Email',    detail: photographerInfo.email,       icon: Mail,     href: `mailto:${photographerInfo.email}` },
  { title: 'LinkedIn', detail: 'linkedin.com/in/joshvantsant', icon: Linkedin, href: 'https://linkedin.com/in/joshvantsant' },
];

/** About Me and Let's Connect, side by side, with the photo carousel below. */
export default function AboutConnect() {
  return (
    <div className="py-20 md:py-28 px-6 lg:px-8 border-t border-border">
      <SEOHead />
      <div className="max-w-6xl mx-auto space-y-16 md:space-y-20">
        <div className="grid lg:grid-cols-[1.35fr_1fr] gap-14 lg:gap-20">

          <ScrollReveal>
            <h2 className="text-4xl md:text-5xl font-light tracking-wide">About Me</h2>
            <p
              className="mt-6 text-lg font-light leading-relaxed text-muted-foreground [&_a]:text-foreground [&_a]:underline [&_a]:underline-offset-4"
              dangerouslySetInnerHTML={{ __html: photographerInfo.biography.split('\n\n')[0] }}
            />
            <dl className="mt-10 grid sm:grid-cols-2 gap-x-8 gap-y-6">
              {stats.map(({ icon: Icon, value, label }) => (
                <div key={label} className="flex items-start gap-3">
                  <Icon className="size-5 mt-1 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                  <div className="flex flex-col-reverse">
                    <dt className="text-sm text-muted-foreground font-light">{label}</dt>
                    <dd className="text-lg font-light">{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
          </ScrollReveal>

          <ScrollReveal delay={0.1}>
            <h2 className="text-4xl md:text-5xl font-light tracking-wide">Let&apos;s Connect</h2>
            <p className="mt-6 text-lg font-light leading-relaxed text-muted-foreground">
              Open to creative opportunities, research collaborations, soft robotics research, and
              interdisciplinary engineering roles.
            </p>
            <ul className="mt-10 border-t border-border">
              {links.map(({ title, detail, icon: Icon, href }) => (
                <li key={title} className="border-b border-border">
                  <a
                    href={href}
                    {...(href.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                    className="group flex items-center gap-4 py-5"
                  >
                    <Icon className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-lg font-light">{title}</span>
                      <span className="block truncate text-sm font-light text-muted-foreground">{detail}</span>
                    </span>
                    <ArrowUpRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </a>
                </li>
              ))}
              <li className="flex items-center gap-4 py-5 text-lg font-light">
                <MapPin className="size-5 shrink-0 text-muted-foreground" strokeWidth={1.5} />
                {photographerInfo.location}
              </li>
            </ul>
          </ScrollReveal>
        </div>

        <ScrollReveal delay={0.1}>
          <div className="max-w-4xl mx-auto">
            <HighlightsCarousel />
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
}
