import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  ChevronDown,
  Cloud,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MailCheck,
  Moon,
  Search,
  Smartphone,
  Sun,
  User as UserIcon,
  Zap,
} from 'lucide-react';
import { SheetCraftLogo } from './Logo';
import { RobotMascot, type MascotMood } from './RobotMascot';
import { SlideTabs, type SlideTabItem } from './slide-tabs';
import type { ThemeMode } from '../../types/sheetcraft';
import {
  COUNTRY_DIAL_OPTIONS,
  formatDisplayInternational,
  type CountryDialOption,
} from '../../lib/phoneFormat';

const HEADER_NAV_ITEMS: SlideTabItem[] = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'about', label: 'About' },
  { id: 'docs', label: 'Docs' },
];

const ROLLING_TABLE_STATUSES = [
  'Live formula =SUM(B1:B3)',
  'Chart synced to column B',
  'Export ready (.xlsx / .csv)',
];

const INITIAL_PREVIEW_ROWS: [string, string, string][] = [
  ['Jan', '42', '+12%'],
  ['Feb', '58', '+18%'],
  ['Mar', '76', '+24%'],
];

const BENEFITS = [
  { icon: Zap, label: 'Analyze faster' },
  { icon: BarChart3, label: 'Visualize easily' },
  { icon: Cloud, label: 'Work smarter' },
];

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.3a7.22 7.22 0 0 1 0-4.6V6.6H1.28a12 12 0 0 0 0 10.8l4.01-3.1z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.6l4.01 3.1C6.23 6.86 8.88 4.75 12 4.75z"
      />
    </svg>
  );
}

/**
 * Subtle, realistic interactive spreadsheet preview with editable cells,
 * live =SUM calculation, dynamic bar chart, and calm rolling status text.
 */
function InteractiveMiniSpreadsheet() {
  const [rows, setRows] = useState<[string, string, string][]>(INITIAL_PREVIEW_ROWS);
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
  const [statusIdx, setStatusIdx] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setStatusIdx((prev) => (prev + 1) % ROLLING_TABLE_STATUSES.length);
    }, 2800);
    return () => window.clearInterval(timer);
  }, []);

  const numericValues = useMemo(
    () =>
      rows.map((row) => {
        const cleaned = row[1].replace(/[^0-9.-]/g, '');
        const parsed = parseFloat(cleaned);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
      }),
    [rows]
  );

  const totalSum = useMemo(
    () => numericValues.reduce((acc, v) => acc + v, 0),
    [numericValues]
  );

  const chartBars = useMemo(() => {
    const maxVal = Math.max(...numericValues, 1);
    return numericValues.map((val, idx) => ({
      label: rows[idx]?.[0] || `R${idx + 1}`,
      value: val,
      pct: Math.max(14, Math.round((val / maxVal) * 100)),
    }));
  }, [numericValues, rows]);

  const updateCell = (r: number, c: number, value: string) => {
    setRows((prev) =>
      prev.map((row, rIdx) => {
        if (rIdx !== r) return row;
        const copy: [string, string, string] = [...row];
        copy[c] = value;
        return copy;
      })
    );
  };

  return (
    <div className="relative mt-8 w-full max-w-[460px]">
      <div className="rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] shadow-[0_8px_28px_-14px_rgba(17,19,24,0.12)] overflow-hidden">
        {/* Minimal window chrome */}
        <div className="h-9 px-3 flex items-center justify-between border-b border-[#E8E5DF] dark:border-[var(--sc-border)] bg-[#F9FAFB] dark:bg-[var(--sc-bg-subtle)]">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="w-2.5 h-2.5 rounded-full bg-[#E8E5DF] dark:bg-white/20" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#E8E5DF] dark:bg-white/20" />
              <span className="w-2.5 h-2.5 rounded-full bg-[#E8E5DF] dark:bg-white/20" />
            </div>
            <div className="flex items-center gap-1.5 ml-2 min-w-0">
              <SheetCraftLogo size={14} className="text-[#302A27] dark:text-white shrink-0" />
              <span className="text-[12px] font-medium text-[#302A27] dark:text-white truncate">
                SheetCraft
              </span>
            </div>
          </div>

          {/* Rolling status line */}
          <div className="h-4 overflow-hidden text-right shrink-0" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={ROLLING_TABLE_STATUSES[statusIdx]}
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: '0%', opacity: 1 }}
                exit={{ y: '-100%', opacity: 0 }}
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                className="block font-mono text-[11px] leading-4 text-[#667085] dark:text-[var(--sc-text-muted)]"
              >
                {ROLLING_TABLE_STATUSES[statusIdx]}
              </motion.span>
            </AnimatePresence>
          </div>
        </div>

        {/* Body: Editable Grid + Synced Bar Chart */}
        <div className="flex flex-col sm:flex-row">
          <div className="flex-1 min-w-0">
            <table className="w-full border-collapse table-fixed">
              <thead>
                <tr className="bg-[#F9FAFB] dark:bg-[var(--sc-bg-subtle)] text-[11px] font-medium text-[#667085] dark:text-[var(--sc-text-muted)]">
                  <th className="w-7 h-7 border-b border-r border-[#E8E5DF] dark:border-[var(--sc-border)] font-normal" />
                  <th className="h-7 border-b border-r border-[#E8E5DF] dark:border-[var(--sc-border)] font-medium">
                    A
                  </th>
                  <th className="h-7 border-b border-r border-[#E8E5DF] dark:border-[var(--sc-border)] font-medium">
                    B
                  </th>
                  <th className="h-7 border-b border-[#E8E5DF] dark:border-[var(--sc-border)] font-medium">
                    C
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rIdx) => (
                  <tr key={rIdx}>
                    <td className="h-8 bg-[#F9FAFB] dark:bg-[var(--sc-bg-subtle)] border-b border-r border-[#E8E5DF] dark:border-[var(--sc-border)] text-center text-[11px] text-[#667085] dark:text-[var(--sc-text-muted)] tabular-nums">
                      {rIdx + 1}
                    </td>
                    {row.map((cell, cIdx) => {
                      const isSelected = selectedCell.r === rIdx && selectedCell.c === cIdx;
                      return (
                        <td
                          key={cIdx}
                          className={`relative h-8 border-b border-[#E8E5DF] dark:border-[var(--sc-border)] ${
                            cIdx < 2 ? 'border-r' : ''
                          } p-0`}
                        >
                          <input
                            id={`auth-preview-cell-${rIdx}-${cIdx}`}
                            name={`authPreviewCell_${rIdx}_${cIdx}`}
                            type="text"
                            value={cell}
                            onFocus={() => setSelectedCell({ r: rIdx, c: cIdx })}
                            onChange={(e) => updateCell(rIdx, cIdx, e.target.value)}
                            aria-label={`Row ${rIdx + 1} Column ${String.fromCharCode(65 + cIdx)}`}
                            className={`w-full h-full px-2 text-[12px] bg-transparent outline-none transition-colors tabular-nums ${
                              cIdx === 1
                                ? 'font-medium text-[#302A27] dark:text-white'
                                : 'text-[#344054] dark:text-[var(--sc-text-muted)]'
                            } ${
                              isSelected
                                ? 'ring-1 ring-inset ring-[#302A27] bg-[#F2EDE6]/60'
                                : 'hover:bg-[#F9FAFB] dark:hover:bg-white/[0.03]'
                            }`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Compact formula summary row */}
            <div className="h-8 px-2.5 flex items-center justify-between text-[11px] bg-white dark:bg-[var(--sc-surface)]">
              <span className="font-mono text-[#667085] dark:text-[var(--sc-text-muted)]">
                fx =SUM(B1:B3)
              </span>
              <span className="font-semibold text-[#302A27] dark:text-white tabular-nums">
                {totalSum.toLocaleString(undefined, { maximumFractionDigits: 1 })}
              </span>
            </div>
          </div>

          {/* Live mini bar chart synced to column B */}
          <div className="sm:w-[132px] border-t sm:border-t-0 sm:border-l border-[#E8E5DF] dark:border-[var(--sc-border)] bg-[#FAFAFC] dark:bg-[var(--sc-bg-subtle)] p-3 flex flex-col justify-between">
            <span className="text-[11px] font-medium text-[#667085] dark:text-[var(--sc-text-muted)]">
              Trend
            </span>
            <div className="mt-2 h-16 flex items-end justify-between gap-2 px-1">
              {chartBars.map((bar, idx) => (
                <div key={idx} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                  <motion.div
                    initial={false}
                    animate={{ height: `${bar.pct}%` }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    className="w-full max-w-[18px] rounded-t-sm"
                    style={{
                      backgroundColor:
                        idx === chartBars.length - 1
                          ? '#C65D38'
                          : idx === 1
                          ? 'rgba(139, 117, 215, 0.62)'
                          : 'rgba(139, 117, 215, 0.36)',
                    }}
                  />
                  <span className="text-[10px] leading-none text-[#667085] dark:text-[var(--sc-text-muted)] truncate max-w-full">
                    {bar.label.slice(0, 3)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      <p className="mt-2 text-[11px] text-[#667085] dark:text-[var(--sc-text-subtle)]">
        Click any cell to edit values and watch the chart recalculate.
      </p>
    </div>
  );
}

interface ModernLoginSignupProps {
  mode: 'signin' | 'signup';
  onModeChange: (mode: 'signin' | 'signup') => void;
  authMethod: 'email' | 'phone';
  onAuthMethodChange: (method: 'email' | 'phone') => void;
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  onNameChange: (val: string) => void;
  onEmailChange: (val: string) => void;
  onPasswordChange: (val: string) => void;
  onConfirmPasswordChange: (val: string) => void;
  showPassword: boolean;
  showConfirmPassword: boolean;
  onTogglePassword: () => void;
  onToggleConfirmPassword: () => void;
  onSubmit: (e: React.FormEvent) => void;
  onGoogleSignIn: () => void;
  googleLoading: boolean;
  // Phone auth props
  phoneCountry: CountryDialOption;
  onPhoneCountryChange: (country: CountryDialOption) => void;
  phoneNumber: string;
  onPhoneNumberChange: (val: string) => void;
  phoneSentTo: string | null;
  phoneCode: string;
  onPhoneCodeChange: (val: string) => void;
  phoneLoading: boolean;
  phoneCooldown: number;
  onSendPhoneCode: (e?: React.FormEvent) => void;
  onVerifyPhoneCode: (e: React.FormEvent) => void;
  onChangePhoneNumber: () => void;
  loading: boolean;
  error: string | null;
  mood: MascotMood;
  lookX: number;
  lookY: number;
  onMoodChange: (mood: MascotMood) => void;
  verificationEmail: string | null;
  onBackToLogin: () => void;
  onBackHome: () => void;
  onNavigateSection?: (sectionId: string) => void;
  theme?: ThemeMode;
  onToggleTheme?: () => void;
  onOpenSupport: () => void;
  onOpenPrivacy: () => void;
}

export function ModernLoginSignup({
  mode,
  onModeChange,
  authMethod,
  onAuthMethodChange,
  name,
  email,
  password,
  confirmPassword,
  onNameChange,
  onEmailChange,
  onPasswordChange,
  onConfirmPasswordChange,
  showPassword,
  showConfirmPassword,
  onTogglePassword,
  onToggleConfirmPassword,
  onSubmit,
  onGoogleSignIn,
  googleLoading,
  phoneCountry,
  onPhoneCountryChange,
  phoneNumber,
  onPhoneNumberChange,
  phoneSentTo,
  phoneCode,
  onPhoneCodeChange,
  phoneLoading,
  phoneCooldown,
  onSendPhoneCode,
  onVerifyPhoneCode,
  onChangePhoneNumber,
  loading,
  error,
  mood,
  lookX,
  lookY,
  onMoodChange,
  verificationEmail,
  onBackToLogin,
  onBackHome,
  onNavigateSection,
  theme = 'light',
  onToggleTheme,
  onOpenSupport,
  onOpenPrivacy,
}: ModernLoginSignupProps) {
  const isSignup = mode === 'signup';
  const [countryMenuOpen, setCountryMenuOpen] = useState(false);
  const [countryQuery, setCountryQuery] = useState('');
  const countryMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!countryMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (countryMenuRef.current && !countryMenuRef.current.contains(e.target as Node)) {
        setCountryMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCountryMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [countryMenuOpen]);

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return COUNTRY_DIAL_OPTIONS;
    return COUNTRY_DIAL_OPTIONS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.dialCode.includes(q) ||
        c.iso.toLowerCase().includes(q)
    );
  }, [countryQuery]);

  const formattedPreview = useMemo(
    () => formatDisplayInternational(phoneNumber, phoneCountry),
    [phoneNumber, phoneCountry]
  );

  const handleHeaderNav = (sectionId: string) => {
    if (onNavigateSection) {
      onNavigateSection(sectionId);
    } else {
      onBackHome();
    }
  };

  return (
    <div className="min-h-screen w-full bg-white dark:bg-[var(--sc-bg)] text-[#302A27] dark:text-[var(--sc-text)] flex flex-col transition-colors">
      {/* Clean top bar matching SheetCraft landing chrome */}
      <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-[var(--sc-bg)]/92  border-b border-[#E8E5DF] dark:border-[var(--sc-border)]">
        <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackHome}
            className="flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SheetCraftLogo size={24} className="text-[#302A27] dark:text-white" />
            <span className="sc-type-body font-bold text-[#302A27] dark:text-white">
              SheetCraft
            </span>
          </button>

          <nav className="hidden md:flex items-center" aria-label="Primary navigation">
            <SlideTabs items={HEADER_NAV_ITEMS} activeId="home" onSelect={handleHeaderNav} />
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {onToggleTheme && (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
                className="w-10 h-10 rounded-full border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] flex items-center justify-center text-[#302A27] dark:text-white hover:bg-[#F9FAFB] dark:hover:bg-[var(--sc-bg-subtle)] transition-colors cursor-pointer"
              >
                {theme === 'light' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            )}

            <button
              type="button"
              onClick={() => onModeChange(isSignup ? 'signin' : 'signup')}
              className="hidden sm:inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] sc-type-caption font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{isSignup ? 'Log In' : 'Get Started'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-8 py-10 sm:py-12">
        <AnimatePresence mode="wait">
          {verificationEmail ? (
            <motion.div
              key="verification-screen"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="w-full max-w-[420px] rounded-2xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] shadow-[0_12px_36px_-18px_rgba(17,19,24,0.12)] p-8 text-center"
            >
              <div className="mx-auto mb-5 w-12 h-12 rounded-xl bg-[#F4F5F7] dark:bg-white/10 border border-[#E8E5DF] dark:border-white/10 flex items-center justify-center text-[#302A27] dark:text-white">
                <MailCheck className="w-5 h-5" />
              </div>

              <h1 className="sc-type-title font-bold text-[#302A27] dark:text-white">
                Verify your email
              </h1>
              <p className="mt-2 sc-type-body text-[#667085] dark:text-[var(--sc-text-muted)]">
                We have sent you a verification email to{' '}
                <span className="font-semibold text-[#302A27] dark:text-white break-all">
                  {verificationEmail}
                </span>
                . Please verify it and log in.
              </p>

              <button
                type="button"
                onClick={onBackToLogin}
                className="mt-6 w-full h-11 rounded-xl bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] sc-type-caption font-semibold hover:opacity-92 transition-opacity inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Login</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="mt-6 pt-4 border-t border-[#E8E5DF] dark:border-[var(--sc-border)] flex items-center justify-center gap-6 sc-type-caption text-[#667085] dark:text-[var(--sc-text-muted)]">
                <button
                  type="button"
                  onClick={onOpenSupport}
                  className="hover:text-[#302A27] dark:hover:text-white transition-colors cursor-pointer"
                >
                  Support
                </button>
                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  className="hover:text-[#302A27] dark:hover:text-white transition-colors cursor-pointer"
                >
                  Privacy
                </button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="auth-split-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              className="w-full max-w-[1080px] grid grid-cols-1 lg:grid-cols-12 gap-7 sm:gap-10 lg:gap-12 items-center"
            >
              {/* LEFT SECTION — Natural, Minimalist Design */}
              <div className="lg:col-span-7 flex flex-col items-start">
                {/* Masked rolling heading — pure dark charcoal/black, zero purple gradient */}
                <div className="overflow-hidden">
                  <motion.h1
                    key={isSignup ? 'heading-signup' : 'heading-signin'}
                    initial={{ y: '105%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    transition={{ duration: 0.56, ease: [0.22, 1, 0.36, 1] }}
                    className="sc-type-display font-bold text-[#302A27] dark:text-white tracking-tight"
                  >
                    {isSignup ? (
                      <>
                        Create Your
                        <br />
                        Account
                      </>
                    ) : (
                      <>
                        Welcome Back
                        <br />
                        to SheetCraft
                      </>
                    )}
                  </motion.h1>
                </div>

                {/* Single clean tagline with rolling entrance */}
                <div className="overflow-hidden mt-4">
                  <motion.p
                    initial={{ y: '110%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    transition={{ duration: 0.48, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                    className="sc-type-body text-[#667085] dark:text-[var(--sc-text-muted)]"
                  >
                    Turn your data into insights with SheetCraft.
                  </motion.p>
                </div>

                {/* Three minimal monochrome benefits */}
                <ul className="mt-6 flex flex-col gap-3">
                  {BENEFITS.map(({ icon: Icon, label }, idx) => (
                    <motion.li
                      key={label}
                      initial={{ y: 10, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      transition={{
                        duration: 0.4,
                        delay: 0.2 + idx * 0.07,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      className="flex items-center gap-3 sc-type-body text-[#344054] dark:text-[var(--sc-text)]"
                    >
                      <span className="w-7 h-7 rounded-full bg-[#F2F4F7] dark:bg-white/10 flex items-center justify-center text-[#667085] dark:text-[var(--sc-text-muted)] shrink-0">
                        <Icon className="w-3.5 h-3.5" strokeWidth={2} />
                      </span>
                      <span>{label}</span>
                    </motion.li>
                  ))}
                </ul>

                {/* Interactive subtle realistic spreadsheet preview */}
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.52, delay: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full"
                >
                  <InteractiveMiniSpreadsheet />
                </motion.div>
              </div>

              {/* RIGHT SECTION — Signup Card + Small 64px Interactive Robot */}
              <div className="lg:col-span-5 flex flex-col items-center">
                {/* Tiny 64px robot perched cleanly on top center edge */}
                <div className="relative z-20 -mb-5">
                  <RobotMascot mood={mood} lookX={lookX} lookY={lookY} />
                </div>

                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.46, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
                  className="w-full max-w-[400px] rounded-2xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] shadow-[0_14px_40px_-20px_rgba(17,19,24,0.14)] px-5 sm:px-8 pt-7 sm:pt-8 pb-6 sm:pb-7"
                >
                  <div className="text-center mb-6">
                    <h2 className="sc-type-title font-bold text-[#302A27] dark:text-white">
                      {authMethod === 'phone'
                        ? phoneSentTo
                          ? 'Verify Code'
                          : 'Phone Sign In'
                        : isSignup
                        ? 'Sign Up'
                        : 'Log In'}
                    </h2>
                    <p className="mt-1 sc-type-caption text-[#667085] dark:text-[var(--sc-text-muted)]">
                      {authMethod === 'phone'
                        ? phoneSentTo
                          ? `Enter the 6-digit SMS code sent to ${phoneSentTo}`
                          : 'Pick your country and we’ll format your number automatically'
                        : isSignup
                        ? 'Get started with SheetCraft today'
                        : 'Log in to access your spreadsheets'}
                    </p>
                  </div>

                  {authMethod === 'phone' ? (
                    <div className="flex flex-col gap-3">
                      {!phoneSentTo ? (
                        <form onSubmit={onSendPhoneCode} className="flex flex-col gap-3">
                          <div className="relative" ref={countryMenuRef}>
                            <label
                              htmlFor="sc-country-picker"
                              className="block mb-1 sc-type-caption font-medium text-[#667085] dark:text-[var(--sc-text-muted)]"
                            >
                              Country / Region
                            </label>
                            <button
                              id="sc-country-picker"
                              type="button"
                              onClick={() => {
                                setCountryMenuOpen((prev) => !prev);
                                setCountryQuery('');
                              }}
                              aria-expanded={countryMenuOpen}
                              aria-haspopup="listbox"
                              className="w-full h-11 px-3.5 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] text-[#302A27] dark:text-white sc-type-caption flex items-center justify-between gap-2 hover:border-[#302A27]/40 focus:outline-none focus:border-[#302A27] dark:focus:border-[#B77958] focus:ring-2 focus:ring-[#302A27]/12 transition-colors cursor-pointer"
                            >
                              <span className="flex items-center gap-2 min-w-0 truncate">
                                <span className="text-[16px] leading-none" aria-hidden="true">
                                  {phoneCountry.flag}
                                </span>
                                <span className="font-medium truncate">{phoneCountry.name}</span>
                                <span className="text-[#667085] dark:text-[var(--sc-text-muted)] font-mono shrink-0">
                                  {phoneCountry.dialCode}
                                </span>
                              </span>
                              <ChevronDown
                                className={`w-4 h-4 text-[#667085] shrink-0 transition-transform ${
                                  countryMenuOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </button>

                            {countryMenuOpen && (
                              <div
                                role="listbox"
                                aria-label="Select country"
                                className="absolute left-0 right-0 mt-1.5 z-40 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] shadow-xl overflow-hidden"
                              >
                                <div className="p-2 border-b border-[#E8E5DF] dark:border-[var(--sc-border)] relative">
                                  <Search className="w-3.5 h-3.5 text-[#667085] absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
                                  <input
                                    id="auth-country-search"
                                    name="countrySearch"
                                    type="text"
                                    value={countryQuery}
                                    onChange={(e) => setCountryQuery(e.target.value)}
                                    placeholder="Search country or +code..."
                                    aria-label="Search country"
                                    autoFocus
                                    className="w-full h-9 pl-8 pr-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-[#FAF9F6] dark:bg-[var(--sc-bg)] sc-type-caption text-[#302A27] dark:text-white placeholder:text-[#948E86] focus:outline-none focus:border-[#302A27]"
                                  />
                                </div>
                                <div className="max-h-52 overflow-y-auto sc-scroll py-1">
                                  {filteredCountries.length === 0 ? (
                                    <p className="px-3 py-3 text-center sc-type-caption text-[#667085]">
                                      No countries match "{countryQuery}"
                                    </p>
                                  ) : (
                                    filteredCountries.map((country) => {
                                      const selected = country.iso === phoneCountry.iso;
                                      return (
                                        <button
                                          key={country.iso}
                                          type="button"
                                          role="option"
                                          aria-selected={selected}
                                          onClick={() => {
                                            onPhoneCountryChange(country);
                                            setCountryMenuOpen(false);
                                            setCountryQuery('');
                                          }}
                                          className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left sc-type-caption transition-colors cursor-pointer ${
                                            selected
                                              ? 'bg-[#F2EDE6] dark:bg-white/10 text-[#302A27] dark:text-white font-semibold'
                                              : 'text-[#302A27] dark:text-white hover:bg-[#F9FAFB] dark:hover:bg-white/5'
                                          }`}
                                        >
                                          <span className="flex items-center gap-2 min-w-0 truncate">
                                            <span className="text-[15px] leading-none" aria-hidden="true">
                                              {country.flag}
                                            </span>
                                            <span className="truncate">{country.name}</span>
                                          </span>
                                          <span className="font-mono text-[#667085] dark:text-[var(--sc-text-muted)] shrink-0">
                                            {country.dialCode}
                                          </span>
                                        </button>
                                      );
                                    })
                                  )}
                                </div>
                              </div>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="sc-phone-input"
                              className="block mb-1 sc-type-caption font-medium text-[#667085] dark:text-[var(--sc-text-muted)]"
                            >
                              Phone Number
                            </label>
                            <div className="flex items-stretch rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] focus-within:border-[#302A27] dark:focus-within:border-[#B77958] focus-within:ring-2 focus-within:ring-[#302A27]/12 transition-colors overflow-hidden">
                              <span className="px-3 flex items-center gap-1.5 bg-[#FAF9F6] dark:bg-[var(--sc-bg-subtle)] border-r border-[#E8E5DF] dark:border-[var(--sc-border)] font-mono sc-type-caption font-medium text-[#302A27] dark:text-white shrink-0">
                                {phoneCountry.dialCode}
                              </span>
                              <input
                                id="sc-phone-input"
                                type="tel"
                                inputMode="tel"
                                value={phoneNumber}
                                onChange={(e) => onPhoneNumberChange(e.target.value)}
                                onFocus={() => onMoodChange('tracking')}
                                onBlur={() => onMoodChange('idle')}
                                placeholder={phoneCountry.placeholder}
                                aria-label="Phone Number"
                                autoComplete="tel-national"
                                className="flex-1 min-w-0 h-11 px-3 bg-transparent sc-type-caption font-mono text-[#302A27] dark:text-white placeholder:text-[#948E86] focus:outline-none"
                              />
                            </div>
                            <p className="mt-1.5 text-[11px] text-[#667085] dark:text-[var(--sc-text-muted)]">
                              Formatted as{' '}
                              <span className="font-mono font-medium text-[#302A27] dark:text-white">
                                {formattedPreview}
                              </span>
                            </p>
                          </div>

                          {error && (
                            <div
                              role="alert"
                              className="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 px-3 py-2 sc-type-caption text-red-700 dark:text-red-300"
                            >
                              {error}
                            </div>
                          )}

                          <button
                            type="submit"
                            disabled={phoneLoading}
                            className="mt-1 w-full h-11 rounded-xl bg-[var(--sc-primary)] hover:bg-[var(--sc-primary-hover)] text-[var(--sc-primary-ink)] sc-type-caption font-semibold transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <span>
                              {phoneLoading ? 'Sending SMS...' : 'Send Verification Code'}
                            </span>
                            {!phoneLoading && <ArrowRight className="w-4 h-4" />}
                          </button>
                        </form>
                      ) : (
                        <form onSubmit={onVerifyPhoneCode} className="flex flex-col gap-3">
                          <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[var(--sc-bg)] border border-[#E8E5DF] dark:border-[var(--sc-border)]">
                            <span className="font-mono sc-type-caption font-medium text-[#302A27] dark:text-white truncate">
                              {phoneSentTo}
                            </span>
                            <button
                              type="button"
                              onClick={onChangePhoneNumber}
                              className="sc-type-caption font-semibold text-[#C65D38] hover:underline shrink-0 cursor-pointer"
                            >
                              Change
                            </button>
                          </div>

                          <div>
                            <label
                              htmlFor="sc-phone-otp"
                              className="block mb-1 sc-type-caption font-medium text-[#667085] dark:text-[var(--sc-text-muted)]"
                            >
                              6-digit verification code
                            </label>
                            <input
                              id="sc-phone-otp"
                              type="text"
                              inputMode="numeric"
                              autoComplete="one-time-code"
                              maxLength={6}
                              value={phoneCode}
                              onChange={(e) => onPhoneCodeChange(e.target.value)}
                              onFocus={() => onMoodChange('privacy')}
                              onBlur={() => onMoodChange('idle')}
                              placeholder="• • • • • •"
                              aria-label="6-digit verification code"
                              className="w-full h-12 px-4 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] text-center text-[18px] tracking-[0.42em] font-mono font-semibold text-[#302A27] dark:text-white placeholder:text-[#948E86] placeholder:tracking-[0.2em] focus:outline-none focus:border-[#302A27] dark:focus:border-[#B77958] focus:ring-2 focus:ring-[#302A27]/12 transition-colors"
                            />
                          </div>

                          {error && (
                            <div
                              role="alert"
                              className="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 px-3 py-2 sc-type-caption text-red-700 dark:text-red-300"
                            >
                              {error}
                            </div>
                          )}

                          <button
                            type="submit"
                            disabled={phoneLoading}
                            className="mt-1 w-full h-11 rounded-xl bg-[var(--sc-primary)] hover:bg-[var(--sc-primary-hover)] text-[var(--sc-primary-ink)] sc-type-caption font-semibold transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
                          >
                            <span>{phoneLoading ? 'Verifying...' : 'Verify & Sign In'}</span>
                            {!phoneLoading && <ArrowRight className="w-4 h-4" />}
                          </button>

                          <button
                            type="button"
                            disabled={phoneLoading || phoneCooldown > 0}
                            onClick={() => onSendPhoneCode()}
                            className="w-full h-9 rounded-xl sc-type-caption font-medium text-[#667085] dark:text-[var(--sc-text-muted)] hover:text-[#302A27] dark:hover:text-white disabled:opacity-50 cursor-pointer"
                          >
                            {phoneCooldown > 0
                              ? `Resend code in ${phoneCooldown}s`
                              : 'Resend code'}
                          </button>
                        </form>
                      )}

                      {/* Invisible reCAPTCHA anchor for Firebase Phone Auth */}
                      <div id="sc-recaptcha-container" className="hidden" aria-hidden="true" />

                      <button
                        type="button"
                        onClick={() => onAuthMethodChange('email')}
                        className="mt-2 inline-flex items-center justify-center gap-1.5 sc-type-caption font-medium text-[#667085] dark:text-[var(--sc-text-muted)] hover:text-[#302A27] dark:hover:text-white transition-colors cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Back to email & password</span>
                      </button>
                    </div>
                  ) : (
                    <>
                      <form onSubmit={onSubmit} className="flex flex-col gap-3">
                        {isSignup && (
                          <div className="relative">
                            <UserIcon className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="auth-full-name"
                              name="name"
                              type="text"
                              value={name}
                              onChange={(e) => onNameChange(e.target.value)}
                              onFocus={() => onMoodChange('tracking')}
                              onBlur={() => onMoodChange('idle')}
                              placeholder="Full Name"
                              aria-label="Full Name"
                              autoComplete="name"
                              className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] sc-type-caption text-[#302A27] dark:text-white placeholder:text-[#948E86] focus:outline-none focus:border-[#302A27] dark:focus:border-[#B77958] focus:ring-2 focus:ring-[#302A27]/12 transition-colors"
                            />
                          </div>
                        )}

                        <div className="relative">
                          <Mail className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="auth-email"
                            name="email"
                            type="email"
                            value={email}
                            onChange={(e) => onEmailChange(e.target.value)}
                            onFocus={() => onMoodChange('tracking')}
                            onBlur={() => onMoodChange('idle')}
                            placeholder="Email Address"
                            aria-label="Email Address"
                            autoComplete="email"
                            className="w-full h-11 pl-10 pr-3.5 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] sc-type-caption text-[#302A27] dark:text-white placeholder:text-[#948E86] focus:outline-none focus:border-[#302A27] dark:focus:border-[#B77958] focus:ring-2 focus:ring-[#302A27]/12 transition-colors"
                          />
                        </div>

                        <div className="relative">
                          <Lock className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                          <input
                            id="auth-password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => {
                              onPasswordChange(e.target.value);
                              onMoodChange('privacy');
                            }}
                            onFocus={() => onMoodChange('privacy')}
                            onBlur={() => onMoodChange('idle')}
                            placeholder="Password"
                            aria-label="Password"
                            autoComplete={isSignup ? 'new-password' : 'current-password'}
                            className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] sc-type-caption text-[#302A27] dark:text-white placeholder:text-[#948E86] focus:outline-none focus:border-[#302A27] dark:focus:border-[#B77958] focus:ring-2 focus:ring-[#302A27]/12 transition-colors"
                          />
                          <button
                            type="button"
                            onClick={onTogglePassword}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                            className="w-8 h-8 flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#302A27] dark:hover:text-white cursor-pointer"
                          >
                            {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                          </button>
                        </div>

                        {isSignup && (
                          <div className="relative">
                            <Lock className="w-4 h-4 text-[#667085] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                            <input
                              id="auth-confirm-password"
                              name="confirmPassword"
                              type={showConfirmPassword ? 'text' : 'password'}
                              value={confirmPassword}
                              onChange={(e) => {
                                onConfirmPasswordChange(e.target.value);
                                onMoodChange('privacy');
                              }}
                              onFocus={() => onMoodChange('privacy')}
                              onBlur={() => onMoodChange('idle')}
                              placeholder="Confirm Password"
                              aria-label="Confirm Password"
                              autoComplete="new-password"
                              className="w-full h-11 pl-10 pr-10 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] sc-type-caption text-[#302A27] dark:text-white placeholder:text-[#948E86] focus:outline-none focus:border-[#302A27] dark:focus:border-[#B77958] focus:ring-2 focus:ring-[#302A27]/12 transition-colors"
                            />
                            <button
                              type="button"
                              onClick={onToggleConfirmPassword}
                              aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                              className="w-8 h-8 flex items-center justify-center absolute right-1.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#302A27] dark:hover:text-white cursor-pointer"
                            >
                              {showConfirmPassword ? (
                                <Eye className="w-4 h-4" />
                              ) : (
                                <EyeOff className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        )}

                        {error && (
                          <div
                            role="alert"
                            className="rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/25 px-3 py-2 sc-type-caption text-red-700 dark:text-red-300"
                          >
                            {error}
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={loading || googleLoading}
                          className="mt-2 w-full h-11 rounded-xl bg-[var(--sc-primary)] hover:bg-[var(--sc-primary-hover)] text-[var(--sc-primary-ink)] sc-type-caption font-semibold transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>
                            {loading
                              ? 'Please wait...'
                              : isSignup
                              ? 'Create Account'
                              : 'Log In'}
                          </span>
                          {!loading && <ArrowRight className="w-4 h-4" />}
                        </button>
                      </form>

                      {/* Minimal divider */}
                      <div className="my-4 flex items-center gap-3">
                        <span className="h-px flex-1 bg-[#E8E5DF] dark:bg-[var(--sc-border)]" />
                        <span className="sc-type-caption text-[#667085] dark:text-[var(--sc-text-muted)]">
                          or
                        </span>
                        <span className="h-px flex-1 bg-[#E8E5DF] dark:bg-[var(--sc-border)]" />
                      </div>

                      <div className="flex flex-col gap-2.5">
                        {/* Continue with Google */}
                        <button
                          type="button"
                          onClick={onGoogleSignIn}
                          disabled={loading || googleLoading}
                          className="w-full h-11 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] hover:bg-[#F9FAFB] dark:hover:bg-white/[0.04] text-[#302A27] dark:text-white sc-type-caption font-medium transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2.5 cursor-pointer"
                        >
                          <GoogleMark />
                          <span>{googleLoading ? 'Connecting...' : 'Continue with Google'}</span>
                        </button>

                        {/* Continue with Phone */}
                        <button
                          type="button"
                          onClick={() => onAuthMethodChange('phone')}
                          disabled={loading || googleLoading}
                          className="w-full h-11 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] hover:bg-[#F9FAFB] dark:hover:bg-white/[0.04] text-[#302A27] dark:text-white sc-type-caption font-medium transition-colors disabled:opacity-50 inline-flex items-center justify-center gap-2.5 cursor-pointer"
                        >
                          <Smartphone className="w-4 h-4 text-[#667085]" />
                          <span>Continue with Phone</span>
                        </button>
                      </div>

                      {/* Mode switch link */}
                      <p className="mt-5 text-center sc-type-caption text-[#667085] dark:text-[var(--sc-text-muted)]">
                        {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
                        <button
                          type="button"
                          onClick={() => onModeChange(isSignup ? 'signin' : 'signup')}
                          className="font-semibold text-[#C65D38] hover:underline cursor-pointer"
                        >
                          {isSignup ? 'Log in' : 'Sign up'}
                        </button>
                      </p>
                    </>
                  )}
                </motion.div>

                <div className="mt-5 flex items-center justify-center gap-5 sc-type-caption text-[#667085] dark:text-[var(--sc-text-subtle)]">
                  <span>Website developed by MANNU</span>
                  <button
                    type="button"
                    onClick={onOpenSupport}
                    className="hover:text-[#302A27] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    Support
                  </button>
                  <button
                    type="button"
                    onClick={onOpenPrivacy}
                    className="hover:text-[#302A27] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    Privacy
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
