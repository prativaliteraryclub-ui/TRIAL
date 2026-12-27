import React, { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';

const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

const RollingDigit = React.memo(function RollingDigit({ digit }: { digit: number }) {
  return (
    <span
      className="relative inline-flex h-[1.15em] overflow-hidden align-top leading-[1.15em]"
      style={{ width: '0.62em' }}
    >
      <span
        className="flex flex-col items-center will-change-transform transition-transform duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        style={{ transform: `translate3d(0, ${-digit * 10}%, 0)` }}
      >
        {DIGITS.map((d) => (
          <span
            key={d}
            className="flex h-[1.15em] w-full items-center justify-center leading-[1.15em]"
          >
            {d}
          </span>
        ))}
      </span>
    </span>
  );
});

interface RollingNumberProps {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

/**
 * Smooth vertical odometer digit roller — digits slide into place without jumping.
 */
export function RollingNumber({
  value,
  prefix = '',
  suffix = '',
  className = '',
}: RollingNumberProps) {
  const formatted = Math.max(0, Math.round(value)).toLocaleString('en-US');
  return (
    <span
      className={`inline-flex items-center tabular-nums select-none ${className}`}
      aria-label={`${prefix}${formatted}${suffix}`}
    >
      {prefix && <span aria-hidden="true">{prefix}</span>}
      {formatted.split('').map((ch, idx) => {
        const isDigit = ch >= '0' && ch <= '9';
        // Key from right so thousands/hundreds columns preserve their roller across edits
        const keyFromRight = formatted.length - idx;
        if (!isDigit) {
          return (
            <span key={`sep-${keyFromRight}-${ch}`} aria-hidden="true" className="leading-[1.15em]">
              {ch}
            </span>
          );
        }
        return <RollingDigit key={`d-${keyFromRight}`} digit={Number(ch)} />;
      })}
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </span>
  );
}

interface TiltSpotlightCardProps {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  spotlightColor?: string;
}

/**
 * 3D perspective tilt card with pointer-following finger glow spotlight.
 */
export function TiltSpotlightCard({
  children,
  className = '',
  maxTilt = 6,
  spotlightColor = 'rgba(198, 93, 56, 0.14)',
}: TiltSpotlightCardProps) {
  const prefersReduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const rotateXRaw = useMotionValue(0);
  const rotateYRaw = useMotionValue(0);
  const spotX = useMotionValue(50);
  const spotY = useMotionValue(50);
  const spotOpacity = useMotionValue(0);

  const rotateX = useSpring(rotateXRaw, { stiffness: 260, damping: 24 });
  const rotateY = useSpring(rotateYRaw, { stiffness: 260, damping: 24 });

  const spotlightBg = useMotionTemplate`radial-gradient(220px circle at ${spotX}% ${spotY}%, ${spotlightColor}, transparent 72%)`;

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    rotateYRaw.set((px - 0.5) * maxTilt * 2);
    rotateXRaw.set(-(py - 0.5) * maxTilt * 2);
    spotX.set(px * 100);
    spotY.set(py * 100);
    spotOpacity.set(1);
  };

  const handleLeave = () => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
    spotOpacity.set(0);
  };

  return (
    <motion.div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={
        prefersReduced
          ? undefined
          : {
              transformPerspective: 900,
              rotateX,
              rotateY,
            }
      }
      className={`relative will-change-transform ${className}`}
    >
      <motion.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[inherit] z-10 transition-opacity duration-200"
        style={{ background: spotlightBg, opacity: spotOpacity }}
      />
      {children}
    </motion.div>
  );
}

/**
 * Compact 3x3 animated dot-matrix loader.
 */
export function DotMatrixLoader({ className = '' }: { className?: string }) {
  const delays = [0, 0.1, 0.2, 0.1, 0.2, 0.3, 0.2, 0.3, 0.4];
  return (
    <div
      className={`inline-grid grid-cols-3 gap-[3px] ${className}`}
      role="status"
      aria-label="Calculating"
    >
      {delays.map((d, i) => (
        <span
          key={i}
          className="w-[4px] h-[4px] rounded-full bg-[#302A27] dark:bg-[#D4724F]"
          style={{
            animation: `scDotPulse 1.1s ease-in-out ${d}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

interface MagneticTabItem {
  id: string;
  label: string;
}

interface MagneticPillSliderProps {
  items: MagneticTabItem[];
  activeId: string;
  onSelect: (id: string) => void;
  layoutId?: string;
  className?: string;
}

/**
 * Rubber-banding / magnetic spring pill slider with overshoot feel.
 */
export function MagneticPillSlider({
  items,
  activeId,
  onSelect,
  layoutId = 'magnetic-slider-pill',
  className = '',
}: MagneticPillSliderProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const targetId = hoveredId || activeId;

  return (
    <div
      onMouseLeave={() => setHoveredId(null)}
      className={`inline-flex items-center gap-1 p-1 rounded-full border border-[var(--sc-border)] bg-[var(--sc-bg-subtle)] ${className}`}
    >
      {items.map((item) => {
        const isActive = item.id === activeId;
        const isTarget = item.id === targetId;
        return (
          <button
            key={item.id}
            type="button"
            onMouseEnter={() => setHoveredId(item.id)}
            onClick={() => onSelect(item.id)}
            className={`relative px-3.5 h-8 rounded-full sc-type-caption font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isActive
                ? 'text-[var(--sc-text)]'
                : 'text-[var(--sc-text-muted)] hover:text-[var(--sc-text)]'
            }`}
          >
            {isTarget && (
              <motion.span
                layoutId={layoutId}
                transition={{ type: 'spring', stiffness: 420, damping: 28, mass: 0.7 }}
                className={`absolute inset-0 rounded-full ${
                  isActive
                    ? 'bg-[var(--sc-surface)] shadow-sm border border-[var(--sc-border)]'
                    : 'bg-[var(--sc-surface)]/70'
                }`}
              />
            )}
            <span className="relative z-10">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}

interface TravellingTooltipProps {
  label: string;
  children: React.ReactNode;
  className?: string;
}

/**
 * Smooth cursor-following travelling tooltip.
 */
export function TravellingTooltip({ label, children, className = '' }: TravellingTooltipProps) {
  const prefersReduced = useReducedMotion();
  const [open, setOpen] = useState(false);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 460, damping: 32 });
  const sy = useSpring(y, { stiffness: 460, damping: 32 });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    x.set(e.clientX - rect.left + 12);
    y.set(e.clientY - rect.top - 34);
  };

  return (
    <div
      className={`relative ${className}`}
      onPointerEnter={() => setOpen(true)}
      onPointerLeave={() => setOpen(false)}
      onPointerMove={handleMove}
    >
      {children}
      <AnimatePresence>
        {open && !prefersReduced && (
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.14 }}
            style={{ x: sx, y: sy }}
            className="pointer-events-none absolute left-0 top-0 z-40 rounded-full bg-[#302A27] dark:bg-white text-white dark:text-[#302A27] px-2.5 py-1 text-[11px] font-medium shadow-md whitespace-nowrap"
          >
            {label}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
