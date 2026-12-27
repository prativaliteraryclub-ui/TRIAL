import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { motion, useSpring } from 'framer-motion';
import confetti from 'canvas-confetti';
import NumberFlow from '@number-flow/react';
import { Check, Award, RefreshCw, LifeBuoy, Shield } from 'lucide-react';
import { cn } from '@/src/lib/utils';
import { buttonVariants } from './button';
import type { BillingCycle, PlanTier } from '@/src/types/sheetcraft';

export function useMediaQuery(query: string) {
  const [value, setValue] = useState(false);
  useEffect(() => {
    const result = window.matchMedia(query);
    setValue(result.matches);
    const onChange = (event: MediaQueryListEvent) => setValue(event.matches);
    result.addEventListener('change', onChange);
    return () => result.removeEventListener('change', onChange);
  }, [query]);
  return value;
}

function MagneticDot({
  mousePosition,
  containerRef,
  seed,
}: {
  mousePosition: { x: number | null; y: number | null };
  containerRef: React.RefObject<HTMLDivElement | null>;
  seed: number;
}) {
  const [initialPos] = useState(() => {
    const pseudoA = ((seed * 9301 + 49297) % 233280) / 233280;
    const pseudoB = ((seed * 4391 + 17389) % 233280) / 233280;
    const size = 1.2 + (((seed * 1973) % 100) / 100) * 1.8;
    const dur = 2.4 + (((seed * 2713) % 100) / 100) * 2.8;
    const delay = (((seed * 1129) % 100) / 100) * 4;
    return {
      topPct: pseudoA * 100,
      leftPct: pseudoB * 100,
      size,
      dur,
      delay,
    };
  });

  const springX = useSpring(0, { stiffness: 110, damping: 18, mass: 0.12 });
  const springY = useSpring(0, { stiffness: 110, damping: 18, mass: 0.12 });

  useEffect(() => {
    if (!containerRef.current || mousePosition.x === null || mousePosition.y === null) {
      springX.set(0);
      springY.set(0);
      return;
    }
    const rect = containerRef.current.getBoundingClientRect();
    const dotX = rect.left + (initialPos.leftPct / 100) * rect.width;
    const dotY = rect.top + (initialPos.topPct / 100) * rect.height;
    const dx = mousePosition.x - dotX;
    const dy = mousePosition.y - dotY;
    const dist = Math.hypot(dx, dy);
    const radius = 380;
    if (dist < radius) {
      const force = 1 - dist / radius;
      springX.set(dx * force * 0.35);
      springY.set(dy * force * 0.35);
    } else {
      springX.set(0);
      springY.set(0);
    }
  }, [mousePosition, initialPos, containerRef, springX, springY]);

  return (
    <motion.div
      className="absolute rounded-full bg-[#302A27]/35 dark:bg-[#D4724F]/40"
      style={{
        top: `${initialPos.topPct}%`,
        left: `${initialPos.leftPct}%`,
        width: `${initialPos.size}px`,
        height: `${initialPos.size}px`,
        x: springX,
        y: springY,
      }}
      initial={{ opacity: 0.15 }}
      animate={{ opacity: [0.1, 0.55, 0.1] }}
      transition={{ duration: initialPos.dur, repeat: Infinity, delay: initialPos.delay }}
    />
  );
}

function InteractiveDotField({
  mousePosition,
  containerRef,
}: {
  mousePosition: { x: number | null; y: number | null };
  containerRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden pointer-events-none" aria-hidden="true">
      {Array.from({ length: 64 }).map((_, i) => (
        <MagneticDot key={i} seed={i + 1} mousePosition={mousePosition} containerRef={containerRef} />
      ))}
    </div>
  );
}

export interface PricingPlan {
  id: PlanTier;
  name: string;
  price: number;
  yearlyPrice: number;
  period: string;
  features: string[];
  description: string;
  buttonText: string;
  isPopular?: boolean;
}

interface PricingSectionProps {
  plans: PricingPlan[];
  title?: string;
  description?: string;
  currentPlan?: PlanTier;
  onSelectPlan?: (plan: PlanTier, cycle: BillingCycle) => void;
  onRestorePurchases?: () => void;
  restoring?: boolean;
  onOpenSupport?: () => void;
  onOpenPrivacy?: () => void;
}

const PricingContext = createContext<{
  isMonthly: boolean;
  setIsMonthly: (value: boolean) => void;
}>({
  isMonthly: false,
  setIsMonthly: () => {},
});

export function PricingSection({
  plans,
  title = 'Simple, Transparent Pricing',
  description = 'Choose the plan that fits your spreadsheets. Priced strictly in USD.',
  currentPlan,
  onSelectPlan,
  onRestorePurchases,
  restoring = false,
  onOpenSupport,
  onOpenPrivacy,
}: PricingSectionProps) {
  const [isMonthly, setIsMonthly] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [mousePosition, setMousePosition] = useState<{ x: number | null; y: number | null }>({
    x: null,
    y: null,
  });

  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    setMousePosition({ x: event.clientX, y: event.clientY });
  };

  return (
    <PricingContext.Provider value={{ isMonthly, setIsMonthly }}>
      <div
        ref={containerRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setMousePosition({ x: null, y: null })}
        className="relative w-full py-12 sm:py-16 overflow-hidden rounded-3xl"
      >
        <InteractiveDotField mousePosition={mousePosition} containerRef={containerRef} />

        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mx-auto text-center flex flex-col items-center gap-2 mb-8">
            <p className="sc-type-caption font-semibold text-[#C65D38] dark:text-[#D4724F]">
              Simple USD Pricing
            </p>
            <h2 className="sc-type-heading font-bold text-[var(--sc-text)]">
              {title}
            </h2>
            <p className="sc-type-body text-[var(--sc-text-muted)]">{description}</p>
          </div>

          <PricingToggle />

          <div
            className={cn(
              'mt-12 grid grid-cols-1 items-stretch gap-8 mx-auto',
              plans.length === 2 ? 'md:grid-cols-2 max-w-4xl' : 'lg:grid-cols-3'
            )}
          >
            {plans.map((plan, index) => (
              <PricingCard
                key={plan.name}
                plan={plan}
                index={index}
                isCurrent={currentPlan === plan.id}
                onSelect={() => onSelectPlan?.(plan.id, isMonthly ? 'monthly' : 'yearly')}
              />
            ))}
          </div>

          {(onRestorePurchases || onOpenSupport || onOpenPrivacy) && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 sc-type-caption text-[var(--sc-text-muted)]">
              {onRestorePurchases && (
                <button
                  type="button"
                  onClick={onRestorePurchases}
                  disabled={restoring}
                  className="inline-flex items-center gap-2 hover:text-[var(--sc-text)] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={cn('w-4 h-4', restoring && 'animate-spin')} />
                  {restoring ? 'Checking cloud plan...' : 'Restore purchases'}
                </button>
              )}
              {onOpenSupport && (
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="inline-flex items-center gap-2 hover:text-[var(--sc-text)] transition-colors cursor-pointer"
                >
                  <LifeBuoy className="w-4 h-4" />
                  Support
                </button>
              )}
              {onOpenPrivacy && (
                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  className="inline-flex items-center gap-2 hover:text-[var(--sc-text)] transition-colors cursor-pointer"
                >
                  <Shield className="w-4 h-4" />
                  Privacy
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </PricingContext.Provider>
  );
}

function PricingToggle() {
  const { isMonthly, setIsMonthly } = useContext(PricingContext);
  const monthlyBtnRef = useRef<HTMLButtonElement>(null);
  const annualBtnRef = useRef<HTMLButtonElement>(null);
  const [pillStyle, setPillStyle] = useState<{ width: number; x: number }>({ width: 0, x: 0 });

  useEffect(() => {
    const btn = isMonthly ? monthlyBtnRef.current : annualBtnRef.current;
    if (btn) {
      setPillStyle({ width: btn.offsetWidth, x: btn.offsetLeft });
    }
  }, [isMonthly]);

  const handleToggle = (monthly: boolean) => {
    if (isMonthly === monthly) return;
    setIsMonthly(monthly);

    if (!monthly) {
      const rect = annualBtnRef.current?.getBoundingClientRect();
      if (!rect) return;
      confetti({
        particleCount: 65,
        spread: 72,
        origin: {
          x: (rect.left + rect.width / 2) / window.innerWidth,
          y: (rect.top + rect.height / 2) / window.innerHeight,
        },
        colors: ['#C65D38', '#B77958', '#302A27', '#E8E5DF'],
        ticks: 220,
        gravity: 1.15,
        decay: 0.94,
        startVelocity: 28,
      });
    }
  };

  return (
    <div className="flex justify-center">
      <div className="relative flex w-fit items-center rounded-full border border-[var(--sc-border)] bg-[var(--sc-surface)] p-1 shadow-sm">
        <motion.div
          className="absolute left-0 top-1 bottom-1 rounded-full bg-[#302A27] dark:bg-[#F3F0EA] dark:text-[#171614]"
          animate={{ width: pillStyle.width, x: pillStyle.x }}
          transition={{ type: 'spring', stiffness: 480, damping: 36 }}
        />
        <button
          ref={monthlyBtnRef}
          type="button"
          onClick={() => handleToggle(true)}
          className={cn(
            'relative z-10 h-10 rounded-full px-6 sc-type-caption font-semibold transition-colors cursor-pointer whitespace-nowrap',
            isMonthly ? 'text-white' : 'text-[var(--sc-text-muted)] hover:text-[var(--sc-text)]'
          )}
        >
          Monthly
        </button>
        <button
          ref={annualBtnRef}
          type="button"
          onClick={() => handleToggle(false)}
          className={cn(
            'relative z-10 h-10 rounded-full px-6 sc-type-caption font-semibold transition-colors cursor-pointer whitespace-nowrap',
            !isMonthly ? 'text-white' : 'text-[var(--sc-text-muted)] hover:text-[var(--sc-text)]'
          )}
        >
          Annual
          <span className={cn('ml-2 sc-type-caption', !isMonthly ? 'text-white/85' : 'text-[#C65D38]')}>
            Save 20%
          </span>
        </button>
      </div>
    </div>
  );
}

function PricingCard({
  plan,
  index,
  isCurrent,
  onSelect,
}: {
  plan: PricingPlan;
  index: number;
  isCurrent: boolean;
  onSelect: () => void;
}) {
  const { isMonthly } = useContext(PricingContext);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const activePrice = isMonthly ? plan.price : plan.yearlyPrice;

  return (
    <motion.div
      initial={{ y: 24, opacity: 0 }}
      whileInView={{ y: plan.isPopular && isDesktop ? -8 : 0, opacity: 1 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1], delay: index * 0.1 }}
      className={cn(
        'rounded-2xl p-5 sm:p-8 flex flex-col relative bg-[var(--sc-surface)]',
        plan.isPopular
          ? 'border-2 border-[#302A27] dark:border-[#B77958] shadow-[0_14px_34px_-18px_rgba(48,42,39,0.22)]'
          : 'border border-[var(--sc-border)]'
      )}
    >
      {plan.isPopular && (
        <div className="absolute top-0 -translate-y-1/2 left-1/2 -translate-x-1/2">
          <div className="bg-[#302A27] h-8 px-4 rounded-full flex items-center gap-2 shadow-sm">
            <Award className="text-white w-4 h-4" />
            <span className="text-white sc-type-caption font-semibold whitespace-nowrap">Most Popular</span>
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col text-center">
        {/* Group 1: Name + description (tight) */}
        <div className="flex flex-col gap-1">
          <h3 className="sc-type-body font-bold text-[var(--sc-text)]">{plan.name}</h3>
          <p className="sc-type-caption text-[var(--sc-text-muted)]">{plan.description}</p>
        </div>

        {/* Group 2: Price + billing note (tight, separated 24px from above) */}
        <div className="mt-6 flex flex-col items-center gap-1">
          <div className="flex items-baseline justify-center gap-1 tabular-nums">
            <span className="sc-type-heading font-bold text-[var(--sc-text)]">
              <NumberFlow
                value={activePrice}
                format={{
                  style: 'currency',
                  currency: 'USD',
                  minimumFractionDigits: Number.isInteger(activePrice) ? 0 : 2,
                  maximumFractionDigits: 2,
                }}
              />
            </span>
            <span className="sc-type-caption font-medium text-[var(--sc-text-muted)]">/ {plan.period}</span>
          </div>
          <p className="sc-type-caption text-[var(--sc-text-muted)] tabular-nums">
            {plan.price === 0
              ? 'Free forever in USD'
              : isMonthly
              ? 'Billed $1.33 monthly in USD (≈ NPR 199/mo)'
              : 'Billed $12.72/year in USD (Save 20%)'}
          </p>
        </div>

        {/* Group 3: Features (separated 32px from price) */}
        <ul role="list" className="mt-8 space-y-4 sc-type-body text-left text-[var(--sc-text)]">
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2">
              <Check className="w-4 h-4 flex-none text-[#C65D38] mt-1" aria-hidden="true" />
              <span>{feature}</span>
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-8">
          <button
            type="button"
            onClick={onSelect}
            className={cn(
              buttonVariants({
                variant: plan.isPopular ? 'default' : 'outline',
                size: 'lg',
              }),
              'w-full rounded-full font-semibold'
            )}
          >
            {isCurrent ? 'Current plan' : plan.buttonText}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
