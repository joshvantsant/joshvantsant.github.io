import { motion } from 'framer-motion';
import { photographerInfo } from '@/data/photographer';
import { ScrollIndicator } from '@/components/ui/ScrollIndicator';

/**
 * Phones keep the full-screen name. Wider screens get the opening animation
 * (components/intro/Intro.tsx) and then start at the projects, so only a
 * hidden heading is left here for screen readers and search engines.
 */
export default function Home() {
  const [firstName, ...rest] = photographerInfo.name.split(' ');
  const lastName = rest.join(' ');

  return (
    <>
      <h1 className="sr-only">{photographerInfo.name}</h1>

      <div className="md:hidden relative overflow-hidden h-screen w-full flex items-center justify-center bg-background border-b border-border">
        <div className="relative text-center space-y-6 max-w-4xl px-6">
          <motion.p
            aria-hidden="true"
            className="text-5xl sm:text-6xl font-extralight tracking-[0.15em] leading-[1.1]"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
          >
            <span className="block">{firstName.toUpperCase()}</span>
            <span className="block whitespace-nowrap">{lastName.toUpperCase()}</span>
          </motion.p>

          <motion.p
            className="text-lg font-light tracking-normal leading-relaxed text-muted-foreground max-w-3xl mx-auto"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1, delay: 0.4 }}
          >
            {photographerInfo.tagline}
          </motion.p>
        </div>

        <motion.div
          className="absolute bottom-12"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.2, duration: 0.8 }}
        >
          <ScrollIndicator />
        </motion.div>
      </div>
    </>
  );
}
