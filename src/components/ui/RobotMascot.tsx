import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

export type MascotMood = 'idle' | 'tracking' | 'privacy' | 'peek' | 'error' | 'success';

interface RobotMascotProps {
  mood: MascotMood;
  lookX?: number; // -1 to 1
  lookY?: number; // -1 to 1
}

/**
 * Minimal 64px robot mascot positioned at the top center of the auth card.
 * - Blinks naturally when idle/tracking (disabled under prefers-reduced-motion)
 * - Closes its eyes when the user focuses or types in password fields (mood === 'privacy')
 * - Subtly tracks horizontal cursor position in name/email fields
 */
export function RobotMascot({ mood, lookX = 0, lookY = 0 }: RobotMascotProps) {
  const [isBlinking, setIsBlinking] = useState(false);

  const clampedX = Math.max(-1, Math.min(1, lookX)) * 3.5;
  const clampedY = Math.max(-1, Math.min(1, lookY)) * 2;
  const isPrivacy = mood === 'privacy';
  const isPeek = mood === 'peek';
  const isError = mood === 'error';
  const isSuccess = mood === 'success';

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || isPrivacy || isSuccess || isError) {
      setIsBlinking(false);
      return;
    }

    let blinkTimeout: number | undefined;
    let closeTimeout: number | undefined;

    const scheduleBlink = () => {
      const wait = 3000 + Math.random() * 2600;
      blinkTimeout = window.setTimeout(() => {
        setIsBlinking(true);
        closeTimeout = window.setTimeout(() => {
          setIsBlinking(false);
          scheduleBlink();
        }, 145);
      }, wait);
    };

    scheduleBlink();
    return () => {
      if (blinkTimeout) window.clearTimeout(blinkTimeout);
      if (closeTimeout) window.clearTimeout(closeTimeout);
    };
  }, [isPrivacy, isSuccess, isError]);

  const eyesClosed = isPrivacy || isBlinking;

  return (
    <motion.div
      animate={
        isError
          ? { x: [0, -5, 5, -3, 3, 0] }
          : isSuccess
          ? { y: [0, -3, 0] }
          : { y: 0 }
      }
      transition={isError ? { duration: 0.34 } : { duration: 0.4, ease: 'easeOut' }}
      className="relative w-16 h-16 mx-auto select-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 72 72"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full drop-shadow-[0_4px_10px_rgba(17,19,24,0.08)]"
      >
        {/* Minimal antenna */}
        <line
          x1="36"
          y1="7"
          x2="36"
          y2="16"
          stroke="#98A2B3"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle
          cx="36"
          cy="6.5"
          r="3.2"
          fill={isSuccess ? '#16A34A' : isError ? '#DC2626' : '#C65D38'}
        />

        {/* Subtle ears */}
        <rect x="7" y="30" width="5.5" height="14" rx="2.75" fill="#D0D5DD" />
        <rect x="59.5" y="30" width="5.5" height="14" rx="2.75" fill="#D0D5DD" />

        {/* Clean head shell */}
        <rect
          x="12"
          y="16"
          width="48"
          height="42"
          rx="14"
          fill="var(--sc-surface, #FFFFFF)"
          stroke={isError ? '#DC2626' : isSuccess ? '#16A34A' : '#E5E7EB'}
          strokeWidth="2"
        />

        {/* Dark visor */}
        <rect x="18" y="23" width="36" height="24" rx="9" fill="#302A27" />

        {/* Eyes */}
        {eyesClosed ? (
          <g>
            <path
              d={isPrivacy ? 'M24.5 35.5 Q28 38.5 31.5 35.5' : 'M24.5 35.5 L31.5 35.5'}
              stroke={isPrivacy ? '#B4A4EC' : '#FFFFFF'}
              strokeWidth="2.3"
              strokeLinecap="round"
            />
            <path
              d={isPrivacy ? 'M40.5 35.5 Q44 38.5 47.5 35.5' : 'M40.5 35.5 L47.5 35.5'}
              stroke={isPrivacy ? '#B4A4EC' : '#FFFFFF'}
              strokeWidth="2.3"
              strokeLinecap="round"
            />
          </g>
        ) : isSuccess ? (
          <g>
            <path
              d="M24.5 36.5 Q28 32 31.5 36.5"
              stroke="#4ADE80"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M40.5 36.5 Q44 32 47.5 36.5"
              stroke="#4ADE80"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          </g>
        ) : (
          <motion.g
            animate={{
              x: isPeek ? 1.5 : clampedX,
              y: isPeek ? 1 : clampedY,
            }}
            transition={{ type: 'spring', stiffness: 300, damping: 26 }}
          >
            <rect
              x="24.5"
              y="31"
              width="6.5"
              height="8.5"
              rx="3.25"
              fill={isError ? '#FCA5A5' : '#FFFFFF'}
            />
            <rect
              x="41"
              y="31"
              width="6.5"
              height="8.5"
              rx="3.25"
              fill={isError ? '#FCA5A5' : '#FFFFFF'}
            />
          </motion.g>
        )}

        {/* Minimal mouth indicator */}
        {isError ? (
          <path
            d="M31.5 53 Q36 50.5 40.5 53"
            stroke="#DC2626"
            strokeWidth="2"
            strokeLinecap="round"
          />
        ) : isSuccess ? (
          <path
            d="M31 51.5 Q36 55 41 51.5"
            stroke="#16A34A"
            strokeWidth="2"
            strokeLinecap="round"
          />
        ) : (
          <path
            d="M32 52 Q36 53.6 40 52"
            stroke="#98A2B3"
            strokeWidth="1.9"
            strokeLinecap="round"
          />
        )}
      </svg>
    </motion.div>
  );
}
