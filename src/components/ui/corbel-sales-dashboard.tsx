import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Info } from 'lucide-react';
import type { DashboardPalette } from '../../types/sheetcraft';

export const PALETTE_OPTIONS: { id: DashboardPalette; label: string; dot: string }[] = [
  { id: 'sage', label: 'Sage', dot: '#176b50' },
  { id: 'pastel', label: 'Warm', dot: '#c65d38' },
  { id: 'ocean', label: 'Ocean', dot: '#0f6e8c' },
  { id: 'mono', label: 'Mono', dot: '#18181b' },
];

export type TileTone = 'sky' | 'mint' | 'lemon' | 'coral';

interface KpiBentoTileProps {
  tone: TileTone;
  label: string;
  value: string | number;
  subtitle: string;
  tooltip: string;
  actionLabel: string;
  onAction: () => void;
  visual: 'bars' | 'sparkline' | 'ring' | 'equalizer';
  progress?: number; // 0..100 for ring
}

export function KpiBentoTile({
  tone,
  label,
  value,
  subtitle,
  tooltip,
  actionLabel,
  onAction,
  visual,
  progress = 64,
}: KpiBentoTileProps) {
  const [showTip, setShowTip] = useState(false);

  const bgVar =
    tone === 'sky'
      ? 'var(--cb-sky)'
      : tone === 'mint'
      ? 'var(--cb-mint)'
      : tone === 'lemon'
      ? 'var(--cb-lemon)'
      : 'var(--cb-coral)';
  const inkVar =
    tone === 'sky'
      ? 'var(--cb-sky-ink)'
      : tone === 'mint'
      ? 'var(--cb-mint-ink)'
      : tone === 'lemon'
      ? 'var(--cb-lemon-ink)'
      : 'var(--cb-coral-ink)';

  return (
    <motion.div
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      style={{ backgroundColor: bgVar, color: inkVar }}
      className="relative rounded-2xl p-6 flex flex-col justify-between min-h-[168px] border border-black/[0.04] dark:border-white/[0.06]"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-center gap-1 sc-type-caption font-semibold opacity-80">
            <span>{label}</span>
            <button
              type="button"
              onMouseEnter={() => setShowTip(true)}
              onMouseLeave={() => setShowTip(false)}
              onFocus={() => setShowTip(true)}
              onBlur={() => setShowTip(false)}
              aria-label={tooltip}
              className="opacity-65 hover:opacity-100 cursor-pointer"
            >
              <Info className="w-4 h-4" />
            </button>
          </div>
          {showTip && (
            <div className="absolute top-12 left-4 right-4 z-20 rounded-lg bg-[var(--sc-surface)] border border-[var(--sc-border)] px-4 py-2 sc-type-caption text-[var(--sc-text)] shadow-md">
              {tooltip}
            </div>
          )}
          <div className="sc-type-title font-bold tracking-tight mt-2 tabular-nums">{value}</div>
          <div className="sc-type-caption opacity-75 mt-1">{subtitle}</div>
        </div>

        {/* Minimal inline SVG data glyph */}
        <div className="shrink-0 opacity-80 mt-1">
          {visual === 'bars' && (
            <svg width="42" height="32" viewBox="0 0 42 32" fill="none">
              <rect x="2" y="18" width="6" height="12" rx="2" fill="currentColor" opacity="0.4" />
              <rect x="12" y="12" width="6" height="18" rx="2" fill="currentColor" opacity="0.65" />
              <rect x="22" y="8" width="6" height="22" rx="2" fill="currentColor" opacity="0.82" />
              <rect x="32" y="4" width="6" height="26" rx="2" fill="currentColor" />
            </svg>
          )}
          {visual === 'sparkline' && (
            <svg width="48" height="32" viewBox="0 0 48 32" fill="none">
              <path
                d="M2 24 L12 19 L21 21 L32 10 L46 6"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="46" cy="6" r="3" fill="currentColor" />
            </svg>
          )}
          {visual === 'ring' && (
            <svg width="36" height="36" viewBox="0 0 36 36">
              <circle cx="18" cy="18" r="14" stroke="currentColor" strokeOpacity="0.22" strokeWidth="4" fill="none" />
              <circle
                cx="18"
                cy="18"
                r="14"
                stroke="currentColor"
                strokeWidth="4"
                fill="none"
                strokeLinecap="round"
                strokeDasharray={88}
                strokeDashoffset={88 - (88 * Math.max(8, Math.min(100, progress))) / 100}
                transform="rotate(-90 18 18)"
              />
            </svg>
          )}
          {visual === 'equalizer' && (
            <svg width="42" height="32" viewBox="0 0 42 32" fill="none">
              <rect x="2" y="14" width="5" height="14" rx="2.5" fill="currentColor" opacity="0.55" />
              <rect x="10" y="6" width="5" height="22" rx="2.5" fill="currentColor" />
              <rect x="18" y="16" width="5" height="12" rx="2.5" fill="currentColor" opacity="0.65" />
              <rect x="26" y="9" width="5" height="19" rx="2.5" fill="currentColor" opacity="0.88" />
              <rect x="34" y="19" width="5" height="9" rx="2.5" fill="currentColor" opacity="0.45" />
            </svg>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={onAction}
        className="mt-4 pt-4 border-t border-dashed border-current/25 flex items-center justify-between sc-type-caption font-semibold hover:opacity-80 transition-opacity cursor-pointer"
      >
        <span>{actionLabel}</span>
        <ArrowUpRight className="w-4 h-4" />
      </button>
    </motion.div>
  );
}

export function WorkspaceScoreCard({
  score,
  breakdown,
}: {
  score: number;
  breakdown: { label: string; done: boolean }[];
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const radius = 64;
  const arcLen = Math.PI * radius;
  const offset = arcLen - (arcLen * clamped) / 100;

  return (
    <div
      style={{ backgroundColor: 'var(--cb-score-bg)', color: 'var(--cb-score-ink)' }}
      className="rounded-2xl p-6 flex flex-col justify-between h-full border border-white/[0.06]"
    >
      <div className="space-y-1">
        <div className="sc-type-body font-semibold opacity-85">Workspace score</div>
        <p className="sc-type-caption opacity-60">
          Calculated honestly from your profile, @username, saved sheets, formulas, and Data Dumps.
        </p>
      </div>

      <div className="my-6 flex flex-col items-center">
        <svg width="170" height="98" viewBox="0 0 170 98">
          <path
            d="M 21 86 A 64 64 0 0 1 149 86"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
          />
          <motion.path
            d="M 21 86 A 64 64 0 0 1 149 86"
            stroke="var(--cb-accent)"
            strokeWidth="12"
            strokeLinecap="round"
            fill="none"
            strokeDasharray={arcLen}
            initial={{ strokeDashoffset: arcLen }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          />
          <text
            x="85"
            y="72"
            textAnchor="middle"
            fill="currentColor"
            fontSize="24"
            fontWeight="700"
            className="tabular-nums"
          >
            {clamped}
          </text>
          <text
            x="85"
            y="90"
            textAnchor="middle"
            fill="currentColor"
            opacity="0.6"
            fontSize="12"
          >
            out of 100
          </text>
        </svg>
      </div>

      <div className="grid grid-cols-2 gap-x-4 gap-y-2 sc-type-caption">
        {breakdown.map((b) => (
          <div key={b.label} className="flex items-center gap-2 opacity-85">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                b.done ? 'bg-[#34C185]' : 'bg-white/25'
              }`}
            />
            <span className={b.done ? 'opacity-100' : 'opacity-55'}>{b.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function MonthlyActivityChart({ data }: { data: number[] }) {
  const [selectedIdx, setSelectedIdx] = useState<number>(new Date().getMonth());
  const safe = data.length === 12 ? data : new Array(12).fill(0);
  const maxVal = Math.max(4, ...safe);
  const avgVal = safe.reduce((a, b) => a + b, 0) / 12;
  const avgPct = Math.min(92, (avgVal / maxVal) * 100);

  return (
    <div className="rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)]/85  p-6 h-full flex flex-col">
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="space-y-1">
          <h3 className="sc-type-body font-semibold text-[var(--sc-text)]">12-Month Workbook Activity</h3>
          <p className="sc-type-caption text-[var(--sc-text-muted)]">
            Workbooks created or updated per month (use arrow keys to inspect)
          </p>
        </div>
        <div className="text-right tabular-nums">
          <div className="sc-type-title font-bold text-[var(--sc-text)]">{safe[selectedIdx]}</div>
          <div className="sc-type-caption text-[var(--sc-text-muted)]">{MONTHS[selectedIdx]} sheets</div>
        </div>
      </div>

      <div
        className="relative flex-1 min-h-[176px] flex items-end gap-2 pt-6 pb-2"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') setSelectedIdx((i) => (i + 1) % 12);
          if (e.key === 'ArrowLeft') setSelectedIdx((i) => (i + 11) % 12);
        }}
        aria-label="Monthly workbook activity bar chart"
      >
        {/* Dashed average line */}
        <div
          style={{ bottom: `calc(${avgPct}% + 24px)` }}
          className="absolute left-0 right-0 border-t border-dashed border-[var(--sc-border-strong)] pointer-events-none flex justify-end"
        >
          <span className="-mt-4 sc-type-caption font-medium text-[var(--sc-text-muted)] bg-[var(--sc-surface)] px-1 tabular-nums">
            Avg {avgVal.toFixed(1)}
          </span>
        </div>

        {safe.map((val, idx) => {
          const isActive = idx === selectedIdx;
          const heightPct = val === 0 ? 12 : Math.max(16, (val / maxVal) * 100);
          return (
            <button
              key={MONTHS[idx]}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              onMouseEnter={() => setSelectedIdx(idx)}
              className="flex-1 flex flex-col items-center gap-2 h-full justify-end group cursor-pointer focus:outline-none"
            >
              <div className="relative w-full flex-1 flex items-end justify-center">
                {isActive && (
                  <div className="absolute -top-6 sc-type-caption font-semibold px-2 rounded bg-[var(--sc-text)] text-[var(--sc-bg)] tabular-nums whitespace-nowrap">
                    {val}
                  </div>
                )}
                <motion.div
                  initial={{ scaleY: 0 }}
                  animate={{ scaleY: 1 }}
                  transition={{ duration: 0.4, delay: idx * 0.025, ease: [0.16, 1, 0.3, 1] }}
                  style={{
                    height: `${heightPct}%`,
                    transformOrigin: 'bottom',
                    backgroundColor: isActive ? 'var(--cb-accent)' : 'transparent',
                  }}
                  className={`w-full max-w-[32px] rounded-t-lg transition-colors ${
                    isActive
                      ? 'shadow-sm'
                      : 'cb-hatch border border-[var(--sc-border)] group-hover:border-[var(--sc-border-strong)]'
                  }`}
                />
              </div>
              <span
                className={`sc-type-caption font-medium ${
                  isActive ? 'text-[var(--sc-text)] font-semibold' : 'text-[var(--sc-text-muted)]'
                }`}
              >
                {MONTHS[idx]}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const DAYPARTS = ['Morning', 'Afternoon', 'Evening', 'Night'];
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export function ActivityHeatmap({ matrix }: { matrix: number[][] }) {
  const [hover, setHover] = useState<{ r: number; c: number; v: number } | null>(null);
  const maxV = Math.max(1, ...matrix.flat());

  return (
    <div className="rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)]/85  p-6 h-full flex flex-col">
      <div className="flex items-center justify-between mb-4">
        <div className="space-y-1">
          <h3 className="sc-type-body font-semibold text-[var(--sc-text)]">Activity Heatmap</h3>
          <p className="sc-type-caption text-[var(--sc-text-muted)]">
            Derived from your real workbook & Data Dump timestamps
          </p>
        </div>
        <div className="sc-type-caption text-[var(--sc-text-muted)] tabular-nums min-h-[16px]">
          {hover ? `${WEEKDAYS[hover.c]} ${DAYPARTS[hover.r]}: ${hover.v}` : 'Hover a cell'}
        </div>
      </div>

      <div className="grid grid-cols-[64px_repeat(7,1fr)] gap-2 items-center sc-type-caption flex-1">
        <div />
        {WEEKDAYS.map((d) => (
          <div key={d} className="text-center text-[var(--sc-text-muted)] font-medium">
            {d}
          </div>
        ))}
        {DAYPARTS.map((part, r) => (
          <div key={part} className="contents">
            <div className="text-[var(--sc-text-muted)] pr-1 truncate">{part}</div>
            {WEEKDAYS.map((_, c) => {
              const v = matrix[r]?.[c] ?? 0;
              const ratio = v / maxV;
              return (
                <button
                  key={`${r}-${c}`}
                  type="button"
                  onMouseEnter={() => setHover({ r, c, v })}
                  onMouseLeave={() => setHover(null)}
                  style={{
                    backgroundColor:
                      v === 0 ? 'var(--sc-bg-subtle)' : 'var(--cb-accent)',
                    opacity: v === 0 ? 1 : 0.25 + ratio * 0.75,
                  }}
                  aria-label={`${WEEKDAYS[c]} ${part}: ${v} updates`}
                  className="h-8 rounded-lg border border-black/[0.04] dark:border-white/[0.05] transition-transform hover:scale-105 cursor-pointer"
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

const DONUT_COLORS = ['#302a27', '#c65d38', '#b77958', '#77746f', '#9e978d', '#d6d1c8'];

export function CategoryDonut({
  items,
  title,
  subtitle,
}: {
  items: { label: string; count: number }[];
  title: string;
  subtitle: string;
}) {
  const [active, setActive] = useState<number>(0);
  const total = Math.max(1, items.reduce((s, i) => s + i.count, 0));
  const r = 46;
  const circ = 2 * Math.PI * r;
  let running = 0;

  return (
    <div className="rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)]/85  p-6 h-full flex flex-col">
      <div className="mb-4 space-y-1">
        <h3 className="sc-type-body font-semibold text-[var(--sc-text)]">{title}</h3>
        <p className="sc-type-caption text-[var(--sc-text-muted)]">{subtitle}</p>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-6 flex-1">
        <div className="relative w-32 h-32 shrink-0">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90">
            {items.map((item, idx) => {
              const frac = item.count / total;
              const dash = frac * circ;
              const dashOffset = -running * circ;
              running += frac;
              const isAct = idx === active;
              return (
                <circle
                  key={item.label}
                  cx="60"
                  cy="60"
                  r={r}
                  fill="none"
                  stroke={DONUT_COLORS[idx % DONUT_COLORS.length]}
                  strokeWidth={isAct ? 16 : 12}
                  strokeDasharray={`${dash} ${circ}`}
                  strokeDashoffset={dashOffset}
                  onMouseEnter={() => setActive(idx)}
                  className="transition-all duration-200 cursor-pointer"
                />
              );
            })}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none tabular-nums">
            <span className="sc-type-title font-bold text-[var(--sc-text)]">
              {items[active]?.count ?? 0}
            </span>
            <span className="sc-type-caption text-[var(--sc-text-muted)] px-2 truncate max-w-[96px]">
              {items[active]?.label ?? ''}
            </span>
          </div>
        </div>

        <ul className="space-y-1 flex-1 w-full">
          {items.map((item, idx) => (
            <li key={item.label}>
              <button
                type="button"
                onMouseEnter={() => setActive(idx)}
                onClick={() => setActive(idx)}
                className={`w-full flex items-center justify-between sc-type-caption py-1 px-2 rounded-lg transition-colors cursor-pointer ${
                  idx === active ? 'bg-[var(--sc-bg-subtle)] font-semibold text-[var(--sc-text)]' : 'text-[var(--sc-text-muted)]'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: DONUT_COLORS[idx % DONUT_COLORS.length] }}
                  />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="tabular-nums ml-2">{item.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
