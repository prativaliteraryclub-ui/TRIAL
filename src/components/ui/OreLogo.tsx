import { useId } from 'react';

export const ORE_COLORS = {
  burntOrange: '#C76542',
  charcoal: '#1F1D1B',
  copper: '#B77A56',
  cream: '#F5F0E9',
  surfaceLight: '#FAF8F4',
  surfaceDark: '#211F1D',
} as const;

interface OreSymbolProps {
  size?: number;
  className?: string;
  /** Use 'monochrome' for single-color contexts; 'brand' renders the exact folded copper-orange ribbon. */
  variant?: 'brand' | 'monochrome';
  tone?: 'auto' | 'light' | 'dark';
}

/**
 * Folded copper-orange rounded diamond ribbon monogram matching the Ore branding board.
 * Two overlapping bands form an open diamond "O" with a crisp tucked fold at top-right,
 * a warm shadowed curve at bottom-left, and a clean diagonal split on the right corner.
 */
export function OreSymbol({
  size = 24,
  className = '',
  variant = 'brand',
  tone = 'auto',
}: OreSymbolProps) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, '');
  const isMono = variant === 'monochrome';

  const upperBandId = `ore-ub-${uid}`;
  const upperFlapId = `ore-uf-${uid}`;
  const lowerFoldId = `ore-lf-${uid}`;
  const lowerBandId = `ore-lb-${uid}`;

  if (isMono) {
    const monoFill =
      tone === 'light'
        ? 'fill-[#FAF8F4]'
        : tone === 'dark'
        ? 'fill-[#1F1D1B]'
        : 'fill-current';
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`shrink-0 ${monoFill} ${className}`}
        aria-hidden="true"
      >
        <path
          d="M27.4 8.6L10.6 25.4C7.9 28.1 7.9 32.5 10.6 35.2L11.4 36L19.6 27.8L31.4 16C34 13.4 37.8 12.8 40.9 14.3L36.6 8.6C34.1 6 29.9 6 27.4 8.6Z"
          opacity="0.96"
        />
        <path
          d="M35 12.2L44.6 18.8C45.3 19.3 46.1 19.9 46.8 20.6L54.9 28.7C55.4 29.2 55.4 30 54.9 30.5L53.2 32.2L37.4 21.8C34.9 20.1 32 19.4 29 19.8L35 12.2Z"
          opacity="0.72"
        />
        <path
          d="M10.4 34.8C10.9 37.2 12.1 39.4 14 41.2L26.8 53.8C27.5 54.5 28.4 55.1 29.3 55.5L32.8 45.6L20.8 36.2C17.8 33.9 13.5 33.3 10.4 34.8Z"
          opacity="0.62"
        />
        <path
          d="M27.8 54.6C30.4 57.1 34.6 57 37.1 54.4L53.7 36.9C54.3 36.2 54.2 35.1 53.4 34.6L47.9 31.1C46.1 30 43.8 30.1 42.1 31.5L26.6 43.9C23.5 46.4 24.4 51.4 27.8 54.6Z"
          opacity="0.9"
        />
      </svg>
    );
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        {/* Top-right tucked fold behind upper arch (deep burnt sienna) */}
        <linearGradient id={upperFlapId} x1="34" y1="11" x2="54" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#862D10" />
          <stop offset="52%" stopColor="#BC5021" />
          <stop offset="100%" stopColor="#A94017" />
        </linearGradient>

        {/* Main sweeping left-to-top orange ribbon */}
        <linearGradient id={upperBandId} x1="10" y1="36" x2="41" y2="10" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C45322" />
          <stop offset="42%" stopColor="#E6823F" />
          <stop offset="78%" stopColor="#EC8E4A" />
          <stop offset="100%" stopColor="#DC7134" />
        </linearGradient>

        {/* Bottom-left curved fold (deep warm rust shadow) */}
        <linearGradient id={lowerFoldId} x1="11" y1="34" x2="31" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#DC7034" />
          <stop offset="38%" stopColor="#A13B16" />
          <stop offset="82%" stopColor="#7A270C" />
          <stop offset="100%" stopColor="#943413" />
        </linearGradient>

        {/* Rising bottom-to-right copper face */}
        <linearGradient id={lowerBandId} x1="25" y1="53" x2="53" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#A33E18" />
          <stop offset="44%" stopColor="#DC7538" />
          <stop offset="85%" stopColor="#EC9353" />
          <stop offset="100%" stopColor="#F09E61" />
        </linearGradient>
      </defs>

      {/* 1. Upper-right tucked flap curving down toward the right split */}
      <path
        d="M35.2 9.2L53.6 26.8C54.6 27.8 55.2 29.2 55.1 30.6C55.1 31.3 54.3 31.6 53.7 31.2L37.4 21.1C34.2 19.2 30.4 18.6 26.8 19.4L35.2 9.2Z"
        fill={`url(#${upperFlapId})`}
      />

      {/* 2. Sweeping upper-left band curving smoothly over the top rounded corner */}
      <path
        d="M8.7 34.4C7.9 31 8.9 27.3 11.4 24.8L26.9 9.3C29.9 6.3 34.7 6.2 37.8 9.1L44.8 15.8C40.1 13.7 34.4 14.5 30.3 18.1L15.4 31.3C13.2 33.2 11.2 35.1 10.2 37.1C9.5 36.4 9 35.4 8.7 34.4Z"
        fill={`url(#${upperBandId})`}
      />

      {/* 3. Lower-left folded return curving under into the bottom corner */}
      <path
        d="M9.6 34.6C10.9 33.3 12.9 33.2 14.5 34.1L29.6 43.3L33.4 48.2L27.9 55.1L12.1 40.6C9.9 38.6 8.9 36.5 9.6 34.6Z"
        fill={`url(#${lowerFoldId})`}
      />

      {/* 4. Lower-right rising copper ribbon with crisp gap below upper-right flap */}
      <path
        d="M27.3 54.6C30.4 57.5 35.3 57.4 38.3 54.4L53.8 38.1C54.6 37.2 54.4 35.8 53.5 35.1L48.4 31.6C46.5 30.3 44.1 30.4 42.3 31.8L26.4 44.1C23.1 46.7 23.7 51.3 27.3 54.6Z"
        fill={`url(#${lowerBandId})`}
      />
    </svg>
  );
}

interface OreWordmarkProps {
  size?: number;
  className?: string;
  tone?: 'auto' | 'light' | 'dark';
  showBadge?: boolean;
}

/**
 * Horizontal Ore logo lockup: folded diamond ribbon symbol + lowercase geometric "ore".
 */
export function OreWordmark({
  size = 24,
  className = '',
  tone = 'auto',
  showBadge = false,
}: OreWordmarkProps) {
  const textClass =
    tone === 'light'
      ? 'text-[#FAF8F4]'
      : tone === 'dark'
      ? 'text-[#1F1D1B]'
      : 'text-[#1F1D1B] dark:text-[#FAF8F4]';

  const fontSize = Math.round(size * 0.94);

  return (
    <span className={`inline-flex items-center gap-2 select-none ${className}`}>
      {showBadge ? (
        <span
          className="inline-flex items-center justify-center rounded-[22%] bg-[#F5F0E9] dark:bg-[#211F1D] shrink-0"
          style={{ width: size + 8, height: size + 8 }}
        >
          <OreSymbol size={Math.max(14, size - 2)} />
        </span>
      ) : (
        <OreSymbol size={size} />
      )}
      <span
        className={`sc-font-heading font-medium tracking-[-0.035em] leading-none lowercase ${textClass}`}
        style={{ fontSize }}
      >
        ore
      </span>
    </span>
  );
}

interface OreAssistantIconProps {
  size?: 'sm' | 'md' | 'lg';
  surface?: 'cream' | 'dark' | 'auto';
  className?: string;
}

/**
 * App-icon tile matching the branding board (warm #F5F0E9 cream or #211F1D dark charcoal).
 */
export function OreAssistantIcon({
  size = 'md',
  surface = 'auto',
  className = '',
}: OreAssistantIconProps) {
  const dims =
    size === 'sm'
      ? { box: 'w-7 h-7 rounded-[8px]', mark: 18 }
      : size === 'lg'
      ? { box: 'w-12 h-12 rounded-[13px]', mark: 30 }
      : { box: 'w-9 h-9 rounded-[10px]', mark: 22 };

  const bgClass =
    surface === 'cream'
      ? 'bg-[#F5F0E9]'
      : surface === 'dark'
      ? 'bg-[#211F1D]'
      : 'bg-[#F5F0E9] dark:bg-[#211F1D]';

  return (
    <span className={`inline-flex items-center justify-center shrink-0 ${bgClass} ${dims.box} ${className}`}>
      <OreSymbol size={dims.mark} />
    </span>
  );
}

interface OreLoaderProps {
  size?: number;
  className?: string;
  label?: string;
}

/**
 * Calm loading pulse using the folded-ribbon Ore mark.
 */
export function OreLoader({ size = 20, className = '', label = 'ore is working' }: OreLoaderProps) {
  return (
    <span
      className={`inline-flex items-center justify-center ore-ribbon-pulse ${className}`}
      role="status"
      aria-label={label}
    >
      <OreSymbol size={size} />
    </span>
  );
}
