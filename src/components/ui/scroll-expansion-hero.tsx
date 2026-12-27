import { useRef, type ReactNode } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

interface ScrollExpansionTabletProps {
  leftWord: string;
  rightWord: string;
  eyebrow?: string;
  subtitle?: string;
  children: ReactNode;
}

/**
 * Smooth scroll-driven tablet expansion frame (inspired by scroll-expansion-hero)
 * using Framer Motion useScroll + useTransform without trapping page wheel scroll.
 */
export function ScrollExpansionTablet({
  leftWord,
  rightWord,
  eyebrow = 'Interactive Preview',
  subtitle = 'Scroll smoothly to expand the multi-tab SheetCraft workbook',
  children,
}: ScrollExpansionTabletProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  // Expand tablet cleanly between 15% and 55% progress
  const scale = useTransform(scrollYProgress, [0.08, 0.48], [0.84, 1]);
  const rotateX = useTransform(scrollYProgress, [0.08, 0.48], [10, 0]);
  const leftX = useTransform(scrollYProgress, [0.08, 0.5], [0, -140]);
  const rightX = useTransform(scrollYProgress, [0.08, 0.5], [0, 140]);
  const headingOpacity = useTransform(scrollYProgress, [0.05, 0.25, 0.62, 0.78], [0.35, 1, 1, 0.25]);

  return (
    <div ref={containerRef} className="relative py-16 sm:py-24 overflow-hidden">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-8">
        <div className="text-center mb-8 flex flex-col items-center gap-2">
          <p className="sc-type-caption font-semibold text-[#C65D38] dark:text-[#D4724F]">{eyebrow}</p>
          <motion.div
            style={{ opacity: headingOpacity }}
            className="flex flex-wrap items-center justify-center gap-x-4 sc-type-heading font-extrabold text-[var(--sc-text)]"
          >
            <motion.span style={{ x: leftX }} className="inline-block will-change-transform">
              {leftWord}
            </motion.span>
            <motion.span
              style={{ x: rightX }}
              className="inline-block text-[#C65D38] dark:text-[#D4724F] will-change-transform"
            >
              {rightWord}
            </motion.span>
          </motion.div>
          <p className="sc-type-body text-[var(--sc-text-muted)]">{subtitle}</p>
        </div>

        <div style={{ perspective: '1400px' }}>
          <motion.div
            style={{ scale, rotateX }}
            className="will-change-transform origin-center rounded-3xl border-8 border-[#111319] dark:border-[#242836] bg-[var(--sc-surface)] shadow-[0_32px_72px_-26px_rgba(15,18,32,0.28)] overflow-hidden"
          >
            {/* Subtle tablet bezel top bar */}
            <div className="h-6 bg-[#111319] dark:bg-[#242836] flex items-center justify-center">
              <span className="w-12 h-1 rounded-full bg-white/20" />
            </div>
            {children}
          </motion.div>
        </div>
      </div>
    </div>
  );
}
