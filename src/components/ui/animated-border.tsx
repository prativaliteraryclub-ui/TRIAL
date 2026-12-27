import { useMemo, type ComponentProps, type Ref } from 'react';

import { useInView } from '@/src/components/ui/animated-border-utils/use-in-view';
import { cn } from '@/src/lib/utils';

function mergeRefs<T>(...refs: (Ref<T> | undefined)[]) {
  return (node: T | null) => {
    for (const ref of refs) {
      if (typeof ref === 'function') ref(node);
      else if (ref) {
        (ref as { current: T | null }).current = node;
      }
    }
  };
}

interface AnimatedBorderProps extends ComponentProps<'div'> {
  /** Seconds for the light to go around once. */
  duration?: number;
  /** Colour of the light: any CSS colour, including theme variables. */
  color?: string;
  /** Border width, in px. */
  width?: number;
  /** Soft outer ambient glow halo behind the travelling rim light. */
  glow?: boolean;
  /** Classes for the surface inside the border, where the content sits. */
  contentClassName?: string;
}

/**
 * A border with a light travelling around it. The light is one rotating
 * layer (transform only, so the compositor does the work), it pauses while
 * off screen, and it holds still with `prefers-reduced-motion`. Set the
 * radius on the component; the surface inside follows it.
 */
function AnimatedBorder({
  duration = 6,
  color = 'var(--sc-accent)',
  width = 1,
  glow = false,
  className,
  contentClassName,
  style,
  children,
  ref,
  ...props
}: AnimatedBorderProps) {
  const [observe, inView] = useInView<HTMLDivElement>({ rootMargin: '100px' });
  const mergedRef = useMemo(() => mergeRefs(ref, observe), [ref, observe]);

  const beamGradient = `conic-gradient(from 0deg, transparent 0 48%, ${color} 72%, #F2A36B 82%, transparent 96%)`;

  return (
    <div ref={mergedRef} className="relative group w-full">
      {glow && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[6px] -z-10 overflow-hidden rounded-[28px] opacity-45 blur-[18px] transition-opacity duration-300 group-hover:opacity-75 group-focus-within:opacity-95 motion-reduce:opacity-30"
        >
          <span
            className="absolute top-1/2 left-1/2 -mt-[100%] -ml-[100%] aspect-square w-[200%] animate-spin motion-reduce:animate-none"
            style={{
              background: beamGradient,
              animationDuration: `${duration}s`,
              animationPlayState: inView ? 'running' : 'paused',
            }}
          />
        </div>
      )}
      <div
        data-slot="animated-border"
        className={cn(
          'bg-[var(--sc-border)] relative isolate overflow-hidden rounded-xl',
          className
        )}
        style={{ padding: width, ...style }}
        {...props}
      >
        {/* Centered with margins rather than a transform, which the spin would overwrite. */}
        <span
          aria-hidden="true"
          data-slot="animated-border-light"
          className="pointer-events-none absolute top-1/2 left-1/2 -mt-[100%] -ml-[100%] aspect-square w-[200%] animate-spin motion-reduce:animate-none"
          style={{
            background: beamGradient,
            animationDuration: `${duration}s`,
            animationPlayState: inView ? 'running' : 'paused',
          }}
        />
        <div
          data-slot="animated-border-content"
          className={cn(
            'bg-[var(--sc-surface)] text-[var(--sc-text)] relative h-full rounded-[inherit]',
            contentClassName
          )}
        >
          {children}
        </div>
      </div>
    </div>
  );
}

export { AnimatedBorder, type AnimatedBorderProps };
export default AnimatedBorder;
