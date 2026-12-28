import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Play,
  Sun,
  Moon,
  Search,
  Undo2,
  Redo2,
  Printer,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Grid,
  Table2,
  Plus,
  X,
  Download,
  ChevronDown,
  FileSpreadsheet,
  Sigma,
  Users,
  Check,
  Menu,
} from 'lucide-react';
import type { BillingCycle, StarterTemplate, Workbook, Worksheet } from '../types/sheetcraft';
import { SheetCraftLogo } from '../components/ui/Logo';
import { GradientButton } from '../components/ui/gradient-button';
import { PricingSection } from '../components/ui/pricing';
import { SlideTabs } from '../components/ui/slide-tabs';
import { ScrollExpansionTablet } from '../components/ui/scroll-expansion-hero';
import { CoverflowCarousel, type CoverflowSlide } from '../components/ui/coverflow-carousel';
import { Footerdemo } from '../components/ui/footer-section';
import { MiniGridPreview } from '../components/ui/MiniGridPreview';
import { SHEETCRAFT_PRICING_PLANS } from './AuthPage';
import { STARTER_TEMPLATES } from '../data/templates';
import { colIndexToLetter, evaluateCellValue, formatDisplayValue } from '../lib/formulaEngine';
import { exportWorkbookToXlsx } from '../lib/excelExport';
import {
  DotMatrixLoader,
  MagneticPillSlider,
  RollingNumber,
  TiltSpotlightCard,
  TravellingTooltip,
} from '../components/ui/hero-craft';

const ROLLING_VERBS = ['Automate.', 'Forecast.', 'Export.', 'Collaborate.'];

gsap.registerPlugin(ScrollTrigger);


const INITIAL_HERO_SHEET: Worksheet = {
  name: 'Revenue',
  columns: [
    { key: 'segment', header: 'Segment', width: 18, format: 'text' },
    { key: 'revenue', header: 'Revenue ($)', width: 16, format: 'currency' },
    { key: 'growth', header: 'YoY Growth', width: 14, format: 'percent' },
    { key: 'owner', header: 'Owner', width: 16, format: 'text' },
    { key: 'status', header: 'Status', width: 14, format: 'text' },
  ],
  rows: [
    ['Enterprise Plan', '4820', '0.18', 'Maya Patel', 'Closed'],
    ['Team Workspaces', '3640', '0.14', 'Lucas Park', 'Active'],
    ['Annual Renewals', '2980', '0.11', 'Elena Novak', 'Closed'],
    ['Education Licenses', '2140', '0.09', 'Aarav Mehta', 'Active'],
    ['Consulting Add-on', '2650', '0.16', 'Nisha Verma', 'Active'],
    ['Starter Upgrades', '1890', '0.12', 'Samir Rao', 'Closed'],
    ['Regional Bundles', '2420', '0.15', 'Clara Hayes', 'Active'],
    ['API Integrations', '2190', '0.21', 'David Lin', 'Review'],
    ['Template Packs', '2050', '0.10', 'Maya Patel', 'Closed'],
    ['Total', '=SUM(B2:B10)', '=AVERAGE(C2:C10)', '', 'Live'],
  ],
};

// Note: B2..B10 sums to 4820+3640+2980+2140+2650+1890+2420+2190+2050 = 24,780 exactly!

const MONTHLY_GROWTH_BARS = [
  { label: 'Jul', value: 42 },
  { label: 'Aug', value: 54 },
  { label: 'Sep', value: 64 },
  { label: 'Oct', value: 72 },
  { label: 'Nov', value: 84 },
  { label: 'Dec', value: 96 },
];

const FEATURE_ROWS = [
  {
    index: '01',
    title: 'Plain-language workbook generation',
    summary: 'Describe a budget, roster, invoice ledger, or forecast in natural English and get structured tabs with clean column types.',
    detail: 'Every column is inferred with appropriate Excel formatting (currency, percentage, date, or plain numbers) so totals work out of the box without manual cleanup.',
  },
  {
    index: '02',
    title: 'Live auditable Excel formulas',
    summary: 'Edit any cell and watch =SUM, =AVERAGE, =IF, and cross-sheet references recalculate immediately in the grid.',
    detail: 'Formulas remain real Excel formula strings rather than hardcoded numbers, both inside SheetCraft and inside every downloaded .xlsx file.',
  },
  {
    index: '03',
    title: 'Messy Data Bump organizing',
    summary: 'Paste rough notes, bills, or lists and let ore turn them into a neat, organized spreadsheet with one click.',
    detail: 'Choose whether to create a fresh sheet tab, append rows, or replace an active worksheet when pulling cleaned data into your editor.',
  },
  {
    index: '04',
    title: 'Peer-to-peer sharing by name or @username',
    summary: 'Claim a unique handle once and send finished workbooks directly to teammates without wrestling with messy attachments.',
    detail: 'Recipients can preview notes, open directly in the SheetCraft editor, accept into their cloud library, or download native .xlsx files.',
  },
  {
    index: '05',
    title: 'True binary .xlsx and .csv export',
    summary: 'Every download preserves frozen header rows, borders, tuned column widths, currency formats, and live Excel formulas.',
    detail: 'Files open cleanly in Microsoft Excel, Google Sheets, and Apple Numbers with zero broken formatting or flattened calculations.',
  },
];

const LANDING_FAQS = [
  {
    q: 'How does voice ore work?',
    a: 'Tap the microphone inside the prompt box to speak directly into text, or launch ore live for a hands-free voice conversation and a live voice transcriber you can copy, download, or save.',
  },
  {
    q: 'Are exported .xlsx files real Excel workbooks?',
    a: 'Yes. Every download creates a real binary Excel file keeping live formulas (like =SUM and =IF), borders, currency formatting, and column widths intact.',
  },
  {
    q: 'What is Data Bump?',
    a: 'Data Bump is a simple space to paste rough notes, lists, or copied records so ore can turn them into clean tables whenever you are ready.',
  },
  {
    q: 'How much does SheetCraft cost?',
    a: 'You can start free forever. Premium unlocks unlimited saved sheets and full cloud capacity at roughly ₹199/month (converted to USD at checkout).',
  },
  {
    q: 'Is my data private and removable?',
    a: 'Yes. Your spreadsheets and Data Bump notes stay inside your private account, analytics only run if you accept cookies, and you can delete your account anytime in Settings.',
  },
];

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'features', label: 'Features' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'faq', label: 'FAQ' },
  { id: 'about', label: 'About' },
  { id: 'docs', label: 'Docs' },
];

interface LandingPageProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  isAuthenticated: boolean;
  onGetStarted: () => void;
  onSignIn: () => void;
  onUseTemplate: (template: StarterTemplate) => void;
  onSelectPlan: (plan: 'free' | 'premium', cycle: BillingCycle) => void;
  onOpenSupport: () => void;
  onOpenPrivacy: () => void;
  onToast: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function LandingPage({
  theme,
  onToggleTheme,
  isAuthenticated,
  onGetStarted,
  onSignIn,
  onUseTemplate,
  onSelectPlan,
  onOpenSupport,
  onOpenPrivacy,
  onToast,
}: LandingPageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [activeNav, setActiveNav] = useState('home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [demoOpen, setDemoOpen] = useState(false);
  const [demoStep, setDemoStep] = useState(0);

  // Interactive Hero Spreadsheet state
  const [heroSheet, setHeroSheet] = useState<Worksheet>(() =>
    JSON.parse(JSON.stringify(INITIAL_HERO_SHEET))
  );
  const [historyStack, setHistoryStack] = useState<Worksheet[]>([]);
  const [redoStack, setRedoStack] = useState<Worksheet[]>([]);
  const [selectedCell, setSelectedCell] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
  const [editingCell, setEditingCell] = useState<{ r: number; c: number } | null>(null);
  const [formulaDraft, setFormulaDraft] = useState<string>(INITIAL_HERO_SHEET.rows[0][0]);
  const [searchQuery, setSearchQuery] = useState('');
  const [cellAlign, setCellAlign] = useState<'left' | 'center' | 'right'>('left');
  const [zoomPct, setZoomPct] = useState(100);
  const [animatedRevenue, setAnimatedRevenue] = useState(0);
  const [typedFormula, setTypedFormula] = useState('');
  const [expandedFeature, setExpandedFeature] = useState<string>('01');
  const [openFaq, setOpenFaq] = useState<number>(0);
  const [rollingVerbIdx, setRollingVerbIdx] = useState(0);
  const [sheetDissolving, setSheetDissolving] = useState(false);
  const [demoSimulating, setDemoSimulating] = useState(false);

  // Secondary Interactive Preview Workbook (3 tabs)
  const previewWorkbook = useMemo(() => STARTER_TEMPLATES[0].workbook, []);
  const [previewTab, setPreviewTab] = useState(0);
  const [previewExpanded, setPreviewExpanded] = useState(false);

  // Coverflow carousel slides built from live MiniGridPreview templates
  const templateSlides = useMemo<CoverflowSlide[]>(
    () =>
      STARTER_TEMPLATES.slice(0, 6).map((tpl) => ({
        alt: tpl.title,
        title: tpl.title,
        subtitle: tpl.category,
        meta: [
          { label: 'Tabs', value: String(tpl.workbook.sheets.length) },
          { label: 'Columns', value: String(tpl.workbook.sheets[0].columns.length) },
        ],
        onSelect: () => onUseTemplate(tpl),
        content: (
          <div className="h-full w-full p-4 flex flex-col justify-between bg-[var(--sc-surface)] text-left">
            <div className="flex flex-col gap-1">
              <span className="sc-type-caption font-semibold text-[#C65D38] dark:text-[#D4724F]">
                {tpl.category}
              </span>
              <h3 className="sc-type-body font-bold text-[var(--sc-text)] truncate">
                {tpl.title}
              </h3>
            </div>
            <div className="my-2 overflow-hidden rounded-lg border border-[var(--sc-border)]">
              <MiniGridPreview sheet={tpl.workbook.sheets[0]} />
            </div>
            <p className="sc-type-caption text-[var(--sc-text-muted)] line-clamp-2">
              {tpl.description}
            </p>
          </div>
        ),
      })),
    [onUseTemplate]
  );

  // Smooth rolling verb cycle (respects reduced motion)
  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const id = window.setInterval(() => {
      setRollingVerbIdx((i) => (i + 1) % ROLLING_VERBS.length);
    }, 2800);
    return () => window.clearInterval(id);
  }, []);

  // Live SUM(B2:B10) computed directly from interactive hero grid!
  const liveSumB2B10 = useMemo(() => {
    const val = evaluateCellValue([heroSheet], 0, 9, 1);
    return typeof val === 'number' && Number.isFinite(val) ? val : 0;
  }, [heroSheet]);

  const [hasFinishedIntroCount, setHasFinishedIntroCount] = useState(false);
  const [revenueTickOffset, setRevenueTickOffset] = useState(0);

  // Continuously tick Total Revenue gently upward so the metric feels alive
  useEffect(() => {
    if (!hasFinishedIntroCount) return;
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;
    const steps = [14, 28, 19, 36, 22, 17, 31];
    let stepIdx = 0;
    const id = window.setInterval(() => {
      const inc = steps[stepIdx % steps.length];
      stepIdx += 1;
      setRevenueTickOffset((prev) => prev + inc);
    }, 1400);
    return () => window.clearInterval(id);
  }, [hasFinishedIntroCount]);

  const displayedRevenue = hasFinishedIntroCount
    ? liveSumB2B10 + revenueTickOffset
    : animatedRevenue;

  // Dynamic revenue chart path computed from B2..B10 values
  const revenueSparkPath = useMemo(() => {
    const vals = heroSheet.rows.slice(0, 9).map((row) => {
      const n = Number(String(row[1]).replace(/[$,\s]/g, ''));
      return Number.isFinite(n) && n > 0 ? n : 1000;
    });
    const min = Math.min(...vals) * 0.7;
    const max = Math.max(...vals) * 1.1;
    const span = Math.max(1, max - min);
    const w = 180;
    const h = 42;
    const points = vals.map((v, i) => {
      const x = (i / (vals.length - 1)) * w;
      const y = h - ((v - min) / span) * (h - 6) - 3;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    return {
      line: `M ${points.join(' L ')}`,
      area: `M 0,${h} L ${points.join(' L ')} L ${w},${h} Z`,
    };
  }, [heroSheet]);

  // Sync formula bar whenever selected cell changes
  useEffect(() => {
    setFormulaDraft(heroSheet.rows[selectedCell.r]?.[selectedCell.c] ?? '');
  }, [selectedCell, heroSheet]);

  // Formula typing animation in floating bottom-right widget
  useEffect(() => {
    const full = '=SUM(B2:B10)';
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setTypedFormula(full);
      return;
    }
    let i = 0;
    const delay = window.setTimeout(() => {
      const timer = window.setInterval(() => {
        i++;
        setTypedFormula(full.slice(0, i));
        if (i >= full.length) window.clearInterval(timer);
      }, 85);
      return () => window.clearInterval(timer);
    }, 650);
    return () => window.clearTimeout(delay);
  }, []);

  // Trigger brief dot-matrix recalculation feel whenever demo modal opens
  useEffect(() => {
    if (!demoOpen) return;
    setDemoSimulating(true);
    const t = window.setTimeout(() => setDemoSimulating(false), 1150);
    return () => window.clearTimeout(t);
  }, [demoOpen]);

  // GSAP Hero & ScrollTrigger Animations
  useEffect(() => {
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setAnimatedRevenue(liveSumB2B10);
      setHasFinishedIntroCount(true);
      return;
    }

    const ctx = gsap.context(() => {
      const root = rootRef.current;
      const selectAll = (selector: string) =>
        root ? Array.from(root.querySelectorAll<HTMLElement | SVGElement>(selector)) : [];

      // Crisp unified masked hero reveal timeline (no bouncing)
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      const navReveal = selectAll('.hero-nav-reveal');
      if (navReveal.length) {
        tl.fromTo(
          navReveal,
          { y: -12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.45, stagger: 0.05 }
        );
      }

      const wordRoll = selectAll('.hero-word-roll');
      if (wordRoll.length) {
        tl.fromTo(
          wordRoll,
          { y: '110%', opacity: 0 },
          { y: '0%', opacity: 1, duration: 0.56, stagger: 0.09 },
          '-=0.28'
        );
      }

      const paraRoll = selectAll('.hero-para-roll');
      if (paraRoll.length) {
        tl.fromTo(
          paraRoll,
          { y: '112%', opacity: 0 },
          { y: '0%', opacity: 1, duration: 0.54, stagger: 0.09 },
          '-=0.3'
        );
      }

      const ctaRoll = selectAll('.hero-cta-roll');
      if (ctaRoll.length) {
        tl.fromTo(
          ctaRoll,
          { y: 16, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.46, stagger: 0.08, clearProps: 'transform' },
          '-=0.28'
        );
      }

      const attrRoll = selectAll('.hero-attr-roll');
      if (attrRoll.length) {
        tl.fromTo(
          attrRoll,
          { y: '110%', opacity: 0 },
          { y: '0%', opacity: 1, duration: 0.44 },
          '-=0.26'
        );
      }

      const sheetWindow = selectAll('.hero-sheet-window');
      if (sheetWindow.length) {
        tl.fromTo(
          sheetWindow,
          { opacity: 0, y: 28, scale: 0.985 },
          { opacity: 1, y: 0, scale: 1, duration: 0.68, ease: 'power3.out' },
          '-=0.32'
        );
      }

      const floatCards = selectAll('.hero-float-card');
      if (floatCards.length) {
        tl.fromTo(
          floatCards,
          { opacity: 0, y: 16, scale: 0.97 },
          { opacity: 1, y: 0, scale: 1, duration: 0.5, stagger: 0.08 },
          '-=0.44'
        );
      }

      // Animated revenue counter $0 -> $24,780
      const counterObj = { val: 0 };
      gsap.to(counterObj, {
        val: 24780,
        duration: 1.5,
        delay: 0.55,
        ease: 'power2.out',
        onUpdate: () => setAnimatedRevenue(Math.round(counterObj.val)),
        onComplete: () => setHasFinishedIntroCount(true),
      });

      // Draw revenue chart line
      const revLine = root?.querySelector<SVGPathElement>('.hero-rev-line');
      if (revLine) {
        const len = revLine.getTotalLength();
        gsap.fromTo(
          revLine,
          { strokeDasharray: len, strokeDashoffset: len },
          { strokeDashoffset: 0, duration: 1.4, delay: 0.65, ease: 'power2.out' }
        );
      }

      // Monthly growth bars rising one by one
      const growthBars = selectAll('.hero-growth-bar');
      if (growthBars.length) {
        gsap.fromTo(
          growthBars,
          { scaleY: 0, transformOrigin: 'bottom center' },
          { scaleY: 1, duration: 0.65, delay: 0.7, stagger: 0.09, ease: 'power3.out' }
        );
      }

      // Smooth scroll-linked parallax drift for hero floating cards
      selectAll('.hero-parallax-up').forEach((el, idx) => {
        gsap.to(el, {
          y: -26 - idx * 12,
          ease: 'none',
          scrollTrigger: {
            trigger: '#home',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.7,
          },
        });
      });

      // Scroll-triggered section reveals (lightweight)
      selectAll('.sc-reveal').forEach((el) => {
        gsap.fromTo(
          el,
          { opacity: 0, y: 26 },
          {
            opacity: 1,
            y: 0,
            duration: 0.6,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 84%',
              once: true,
            },
          }
        );
      });
    }, rootRef);

    return () => ctx.revert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Scroll-spy for navbar active pill
  useEffect(() => {
    const onScroll = () => {
      const scrollY = window.scrollY + 140;
      const order = ['docs', 'about', 'pricing', 'features', 'home'];
      for (const id of order) {
        const el = document.getElementById(id);
        if (el && el.offsetTop <= scrollY) {
          setActiveNav(id);
          break;
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const commitCellValue = (r: number, c: number, newVal: string) => {
    const prevVal = heroSheet.rows[r]?.[c] ?? '';
    if (prevVal === newVal) return;
    setHistoryStack((h) => [...h.slice(-15), JSON.parse(JSON.stringify(heroSheet))]);
    setRedoStack([]);
    setHeroSheet((prev) => {
      const nextRows = prev.rows.map((row, rIdx) =>
        rIdx === r ? row.map((cell, cIdx) => (cIdx === c ? newVal : cell)) : row
      );
      return { ...prev, rows: nextRows };
    });
  };

  const handleUndo = () => {
    if (!historyStack.length) return;
    const prev = historyStack[historyStack.length - 1];
    setRedoStack((r) => [...r, JSON.parse(JSON.stringify(heroSheet))]);
    setHistoryStack((h) => h.slice(0, -1));
    setHeroSheet(prev);
  };

  const handleRedo = () => {
    if (!redoStack.length) return;
    const next = redoStack[redoStack.length - 1];
    setHistoryStack((h) => [...h, JSON.parse(JSON.stringify(heroSheet))]);
    setRedoStack((r) => r.slice(0, -1));
    setHeroSheet(next);
  };

  const handleResetHeroSheet = () => {
    setSheetDissolving(true);
    window.setTimeout(() => {
      setHeroSheet(JSON.parse(JSON.stringify(INITIAL_HERO_SHEET)));
      setHistoryStack([]);
      setRedoStack([]);
      setSheetDissolving(false);
      onToast('info', 'Sample sheet reset', 'Restored original $24,780 demo values.');
    }, 320);
  };

  const handleDownloadHeroXlsx = async () => {
    const wb: Workbook = {
      title: 'SheetCraft Demo Revenue',
      filename: 'SheetCraft_Revenue_Demo.xlsx',
      category: 'Business',
      summary: 'Interactive landing page revenue demo with live Excel SUM and AVERAGE formulas.',
      sheets: [heroSheet],
    };
    await exportWorkbookToXlsx(wb, 'USD');
    onToast('success', 'Excel workbook exported', 'Downloaded SheetCraft_Revenue_Demo.xlsx with live formulas.');
  };

  const scrollToSection = (id: string) => {
    setActiveNav(id);
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const selectedRefLabel = `${colIndexToLetter(selectedCell.c)}${selectedCell.r + 2}`;

  return (
    <div ref={rootRef} className="min-h-screen bg-[var(--sc-bg)] text-[var(--sc-text)] transition-colors">
      {/* STICKY 3-ZONE TOP BAR (64px tall on 8px grid) */}
      <header className="sticky top-0 z-40 h-16 bg-[var(--sc-bg)]/92  border-b border-[var(--sc-border)]/70">
        <div className="max-w-[1280px] mx-auto h-full px-4 sm:px-8 flex items-center justify-between gap-4">
          {/* Left: Brand mark */}
          <button
            type="button"
            onClick={() => scrollToSection('home')}
            className="hero-nav-reveal flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SheetCraftLogo size={24} className="text-[var(--sc-text)]" />
            <span className="sc-type-body font-bold text-[var(--sc-text)]">SheetCraft</span>
          </button>

          {/* Center: Gliding SlideTabs pill nav */}
          <nav className="hero-nav-reveal hidden md:flex items-center" aria-label="Primary navigation">
            <SlideTabs items={NAV_ITEMS} activeId={activeNav} onSelect={scrollToSection} />
          </nav>

          {/* Right: Theme toggle + primary Get Started pill */}
          <div className="hero-nav-reveal flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              className="w-10 h-10 rounded-full border border-[var(--sc-border)] bg-[var(--sc-surface)] flex items-center justify-center text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] transition-colors cursor-pointer"
            >
              {theme === 'light' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onGetStarted}
              className="hidden sm:inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] sc-type-caption font-semibold hover:opacity-90 active:scale-[0.98] transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{isAuthenticated ? 'Workspace' : 'Get Started'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle menu"
              className="md:hidden w-10 h-10 rounded-full border border-[var(--sc-border)] flex items-center justify-center text-[var(--sc-text)] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="md:hidden absolute top-16 left-0 right-0 bg-[var(--sc-surface)] border-b border-[var(--sc-border)] p-4 shadow-lg flex flex-col gap-2"
            >
              {NAV_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => scrollToSection(item.id)}
                  className="text-left h-10 px-4 rounded-lg sc-type-body font-medium text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] cursor-pointer"
                >
                  {item.label}
                </button>
              ))}
              <div className="pt-4 mt-2 border-t border-[var(--sc-border)] flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onSignIn();
                  }}
                  className="flex-1 h-10 rounded-full border border-[var(--sc-border)] sc-type-caption font-semibold text-[var(--sc-text)] cursor-pointer"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onGetStarted();
                  }}
                  className="flex-1 h-10 rounded-full bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] sc-type-caption font-semibold cursor-pointer"
                >
                  Get Started
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* HERO SECTION */}
      <section
        id="home"
        className="relative bg-[var(--sc-bg)] pt-12 sm:pt-20 pb-14 sm:pb-24 px-4 sm:px-8 overflow-x-clip"
      >
        {/* Subtle warm editorial grid & copper ambient glow */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute inset-0 opacity-[0.42] dark:opacity-[0.16]"
            style={{
              backgroundImage:
                'linear-gradient(to right, var(--sc-border) 1px, transparent 1px), linear-gradient(to bottom, var(--sc-border) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
              maskImage: 'radial-gradient(ellipse 72% 58% at 50% 24%, #000 35%, transparent 100%)',
              WebkitMaskImage:
                'radial-gradient(ellipse 72% 58% at 50% 24%, #000 35%, transparent 100%)',
            }}
          />
          <div
            className="absolute left-1/2 -top-24 -translate-x-1/2 w-[780px] h-[460px] rounded-full blur-[96px] opacity-30 dark:opacity-22"
            style={{
              background:
                'radial-gradient(circle, rgba(226,133,86,0.65) 0%, rgba(198,93,56,0.22) 48%, transparent 74%)',
            }}
          />
        </div>

        <div className="relative z-10 max-w-[1180px] mx-auto flex flex-col items-center text-center">
          <div className="flex flex-col items-center gap-3">
            {/* Logo expand intro reveal */}
            <motion.div
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col sm:flex-row items-center justify-center gap-3"
            >
              <motion.div
                initial={{ rotate: -14, scale: 0.65 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] flex items-center justify-center shadow-sm"
              >
                <SheetCraftLogo size={28} className="text-[var(--sc-text)]" />
              </motion.div>
              <motion.h1
                initial={{ opacity: 0, x: -12, clipPath: 'inset(0 100% 0 0)' }}
                animate={{ opacity: 1, x: 0, clipPath: 'inset(0 0% 0 0)' }}
                transition={{ duration: 0.62, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
                className="text-[38px] sm:text-[48px] leading-[1.08] font-bold tracking-[-0.035em] text-[var(--sc-text)]"
              >
                SheetCraft
              </motion.h1>
            </motion.div>

            <h2 className="sc-font-heading text-[22px] sm:text-[27px] leading-[1.28] font-semibold tracking-[-0.025em] flex flex-wrap items-baseline justify-center gap-x-2 text-balance mt-1">
              <span className="overflow-hidden inline-flex">
                <span className="hero-word-roll inline-block text-[var(--sc-text)]">Build.</span>
              </span>
              <span className="overflow-hidden inline-flex">
                <span className="hero-word-roll inline-block text-[var(--sc-text)]">Analyze.</span>
              </span>
              <span
                className="overflow-hidden inline-flex relative align-baseline min-w-[4.5em] justify-start text-left"
                style={{ height: '1.25em' }}
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={ROLLING_VERBS[rollingVerbIdx]}
                    initial={{ y: '105%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    exit={{ y: '-105%', opacity: 0 }}
                    transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
                    className="sc-font-heading inline-block font-semibold text-[#C65D38] dark:text-[#E08A68] origin-center will-change-transform whitespace-nowrap"
                  >
                    {ROLLING_VERBS[rollingVerbIdx]}
                  </motion.span>
                </AnimatePresence>
              </span>
            </h2>
          </div>

          {/* Subtitle (responsive natural wrap on phones) */}
          <p className="hero-para-roll mt-4 max-w-[512px] px-2 sc-type-body text-[var(--sc-text-muted)] text-balance will-change-transform">
            A modern spreadsheet experience to organize data, gain insights, and save time effortlessly.
          </p>

          {/* Group 2: Primary CTAs */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <GradientButton
              type="button"
              onClick={onGetStarted}
              className="hero-cta-roll h-12 px-7 py-0 rounded-[12px] text-[15px]"
            >
              <span>{isAuthenticated ? 'Open Workspace' : 'Get Started'}</span>
              <ArrowRight className="w-4 h-4" />
            </GradientButton>

            <motion.button
              whileHover={{ scale: 1.025 }}
              whileTap={{ scale: 0.965 }}
              transition={{ type: 'spring', stiffness: 460, damping: 24 }}
              type="button"
              onClick={() => setDemoOpen(true)}
              className="hero-cta-roll sc-keycap inline-flex items-center gap-2 h-12 px-6 rounded-full text-[var(--sc-text)] sc-type-body font-semibold hover:bg-[var(--sc-bg-subtle)] transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Watch Demo</span>
            </motion.button>
          </div>

          <div className="overflow-hidden mt-4">
            <p className="hero-attr-roll sc-type-caption font-medium text-[var(--sc-text-subtle)] will-change-transform">
              Website developed by MANNU
            </p>
          </div>
        </div>

        {/* Interactive Spreadsheet Window + 4 Floating Cards (parallax + 3D tilt + rolling odometer numbers) */}
        <div className="relative z-10 max-w-[1180px] mx-auto mt-10 sm:mt-14 px-0 sm:px-6 lg:px-16">
          {/* FLOATING CARD 1: Top-left Total Revenue */}
          <div className="hero-float-card hero-parallax-up hidden lg:block absolute -left-2 xl:-left-6 top-6 z-20 -rotate-2">
            <TiltSpotlightCard className="sc-squircle w-[244px] bg-[var(--sc-surface)]  border border-[var(--sc-border)] p-4 text-left">
              <div className="flex items-center gap-2 sc-type-caption font-medium text-[var(--sc-text-muted)]">
                <span className="inline-flex items-end gap-1 h-4">
                  <span className="w-1 h-2 rounded-sm bg-[#B77958]" />
                  <span className="w-1 h-3 rounded-sm bg-[#302A27] dark:bg-[#EAE4DC]" />
                  <span className="w-1 h-4 rounded-sm bg-[#C65D38]" />
                </span>
                <span>Total Revenue</span>
              </div>
              <div className="mt-2 flex items-baseline gap-2 tabular-nums">
                <RollingNumber
                  value={displayedRevenue}
                  prefix="$"
                  className="sc-font-heading sc-type-title font-bold text-[var(--sc-text)]"
                />
                <span className="sc-type-caption font-semibold text-emerald-600 dark:text-emerald-400">
                  ↑ 12.5%
                </span>
              </div>
              <svg viewBox="0 0 180 42" className="w-full h-10 mt-2 overflow-visible" aria-hidden="true">
                <defs>
                  <linearGradient id="revGrad" x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor="#C65D38" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#C65D38" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={revenueSparkPath.area} fill="url(#revGrad)" />
                <path
                  className="hero-rev-line"
                  d={revenueSparkPath.line}
                  fill="none"
                  stroke="#C65D38"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </TiltSpotlightCard>
          </div>

          {/* FLOATING CARD 3: Top-right Monthly Growth */}
          <div className="hero-float-card hero-parallax-up hidden lg:block absolute -right-2 xl:-right-6 -top-2 z-20 rotate-2">
            <TiltSpotlightCard className="sc-squircle w-[240px] bg-[var(--sc-surface)]  border border-[var(--sc-border)] p-4 text-left">
              <div className="sc-type-caption font-semibold text-[var(--sc-text)] mb-4">Monthly Growth</div>
              <div className="flex items-end justify-between gap-2 h-20">
                {MONTHLY_GROWTH_BARS.map((bar) => (
                  <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                    <div className="w-full flex-1 flex items-end justify-center">
                      <div
                        className="hero-growth-bar w-4 rounded-t-md bg-gradient-to-b from-[#C65D38] to-[#D9A182]"
                        style={{ height: `${bar.value}%` }}
                      />
                    </div>
                    <span className="sc-type-caption font-medium text-[var(--sc-text-muted)]">{bar.label}</span>
                  </div>
                ))}
              </div>
            </TiltSpotlightCard>
          </div>

          {/* FLOATING CARD 4: Bottom-right Formula live pill with travelling tooltip & rolling output */}
          <div className="hero-float-card hero-parallax-up hidden lg:block absolute -right-2 xl:-right-4 bottom-20 z-20">
            <TravellingTooltip label="Try editing column B">
              <TiltSpotlightCard className="sc-squircle flex items-center gap-2 bg-[var(--sc-surface)]  border border-[var(--sc-border)] px-3.5 py-2">
                <div className="sc-duotone-chip w-8 h-8 rounded-full text-[#C65D38] dark:text-[#D4724F] flex items-center justify-center font-mono italic font-bold sc-type-caption shrink-0">
                  fx
                </div>
                <div className="px-2 py-1 rounded-lg bg-[var(--sc-bg-subtle)] border border-[var(--sc-border)] font-mono sc-type-caption text-[var(--sc-text)] min-w-[128px] text-left">
                  {typedFormula || '=SUM(B2:B10)'}
                </div>
                <div className="px-2 py-1 rounded-lg bg-[var(--sc-surface-muted)] font-semibold sc-type-body text-[var(--sc-text)]">
                  <RollingNumber value={liveSumB2B10} />
                </div>
              </TiltSpotlightCard>
            </TravellingTooltip>
          </div>

          {/* Mobile / Tablet Total Revenue & Live Formula strip — visible immediately above the grid */}
          <div className="grid grid-cols-2 gap-3 mb-4 lg:hidden">
            <div className="rounded-xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-3.5 text-left flex flex-col gap-1 min-w-0">
              <div className="flex items-center gap-1.5 sc-type-caption font-medium text-[var(--sc-text-muted)]">
                <span className="inline-flex items-end gap-0.5 h-3">
                  <span className="w-0.5 h-1.5 rounded-sm bg-[#B77958]" />
                  <span className="w-0.5 h-2 rounded-sm bg-[#302A27] dark:bg-[#EAE4DC]" />
                  <span className="w-0.5 h-3 rounded-sm bg-[#C65D38]" />
                </span>
                <span className="truncate">Total Revenue</span>
              </div>
              <RollingNumber
                value={displayedRevenue}
                prefix="$"
                className="text-[19px] sm:text-[22px] leading-tight font-bold tabular-nums text-[var(--sc-text)]"
              />
              <div className="text-[11.5px] font-semibold text-emerald-600 dark:text-emerald-400">↑ 12.5%</div>
            </div>
            <div className="rounded-xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-3.5 text-left flex flex-col gap-1 min-w-0">
              <div className="sc-type-caption font-medium text-[var(--sc-text-muted)] truncate">Live Formula</div>
              <div className="text-[11.5px] sm:text-[12px] font-mono text-[#C65D38] dark:text-[#D4724F] truncate">=SUM(B2:B10)</div>
              <RollingNumber
                value={liveSumB2B10}
                className="text-[19px] sm:text-[22px] leading-tight font-bold tabular-nums text-[var(--sc-text)]"
              />
            </div>
          </div>

          {/* CENTER: Real Working Interactive Spreadsheet Browser Window */}
          <div className="hero-sheet-window sc-squircle relative z-10 mx-auto max-w-[880px] border border-[#DFDBD3] dark:border-[#3A352F] bg-[var(--sc-surface)] shadow-[0_32px_90px_-34px_rgba(37,36,34,0.28),0_18px_48px_-24px_rgba(198,93,56,0.24)] overflow-hidden text-left">
            {/* Title bar */}
            <div className="flex items-center justify-between gap-2 sm:gap-4 px-3 sm:px-4 py-2 border-b border-[var(--sc-border)] bg-[var(--sc-bg)]">
              <div className="flex items-center gap-2 sm:gap-4 min-w-0">
                <div className="hidden sm:flex items-center gap-2 shrink-0" aria-hidden="true">
                  <span className="w-2 h-2 rounded-full bg-[#FF5F57]" />
                  <span className="w-2 h-2 rounded-full bg-[#FEBC2E]" />
                  <span className="w-2 h-2 rounded-full bg-[#28C840]" />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <SheetCraftLogo size={16} className="text-[var(--sc-text)]" />
                  <span className="sc-type-body font-bold text-[var(--sc-text)]">SheetCraft</span>
                </div>
              </div>

              <div className="relative w-32 sm:w-56 min-w-0">
                <Search className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[var(--sc-text-subtle)] absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  id="hero-sheet-search"
                  name="heroSheetSearch"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search..."
                  className="w-full h-8 pl-8 pr-3 rounded-full bg-[var(--sc-bg-subtle)] border border-[var(--sc-border)] sc-type-caption text-[var(--sc-text)] placeholder:text-[var(--sc-text-subtle)] focus:outline-none focus:border-[#302A27] dark:focus:border-[#B77958]"
                />
              </div>
            </div>

            {/* Menu bar */}
            <div className="flex items-center justify-between gap-4 px-4 py-2 border-b border-[var(--sc-border)] sc-type-caption text-[var(--sc-text-muted)] overflow-x-auto sc-scroll">
              <div className="flex items-center gap-4 whitespace-nowrap">
                {['File', 'Edit', 'View', 'Insert', 'Format', 'Data', 'Tools', 'Help'].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      if (m === 'File') handleDownloadHeroXlsx();
                      else if (m === 'Edit') handleResetHeroSheet();
                      else if (m === 'Help') onOpenSupport();
                      else onGetStarted();
                    }}
                    className="hover:text-[var(--sc-text)] transition-colors cursor-pointer"
                  >
                    {m}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleDownloadHeroXlsx}
                className="inline-flex items-center gap-2 sc-type-caption font-semibold text-[#C65D38] dark:text-[#D4724F] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Export .xlsx
              </button>
            </div>

            {/* Toolbar */}
            <div className="flex items-center gap-2 px-4 py-2 border-b border-[var(--sc-border)] bg-[var(--sc-bg-subtle)]/55 overflow-x-auto sc-scroll">
              <button
                type="button"
                onClick={handleUndo}
                disabled={!historyStack.length}
                title="Undo"
                className="sc-keycap w-8 h-8 flex items-center justify-center rounded-lg disabled:opacity-35 text-[var(--sc-text)] cursor-pointer"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleRedo}
                disabled={!redoStack.length}
                title="Redo"
                className="sc-keycap w-8 h-8 flex items-center justify-center rounded-lg disabled:opacity-35 text-[var(--sc-text)] cursor-pointer"
              >
                <Redo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                title="Print"
                className="sc-keycap w-8 h-8 flex items-center justify-center rounded-lg text-[var(--sc-text)] cursor-pointer"
              >
                <Printer className="w-4 h-4" />
              </button>
              <span className="h-4 w-px bg-[var(--sc-border)]" />
              <button
                type="button"
                onClick={() => setZoomPct((z) => (z === 100 ? 110 : z === 110 ? 90 : 100))}
                className="inline-flex items-center gap-1 h-8 px-2 rounded-lg sc-type-caption font-medium text-[var(--sc-text)] hover:bg-[var(--sc-surface-muted)] tabular-nums cursor-pointer"
              >
                {zoomPct}%
                <ChevronDown className="w-4 h-4" />
              </button>
              <span className="h-4 w-px bg-[var(--sc-border)]" />
              <button
                type="button"
                onClick={() => setSelectedCell({ r: 9, c: 1 })}
                className="w-8 h-8 rounded-lg sc-type-caption font-semibold text-[var(--sc-text)] hover:bg-[var(--sc-surface-muted)] cursor-pointer"
                title="Jump to SUM formula"
              >
                $
              </button>
              <button
                type="button"
                onClick={() => setSelectedCell({ r: 9, c: 2 })}
                className="w-8 h-8 rounded-lg sc-type-caption font-semibold text-[var(--sc-text)] hover:bg-[var(--sc-surface-muted)] cursor-pointer"
                title="Jump to AVERAGE formula"
              >
                %
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedCell({ r: 9, c: 1 });
                  setFormulaDraft('=SUM(B2:B10)');
                }}
                className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-[var(--sc-surface-muted)] text-[#C65D38] dark:text-[#D4724F] cursor-pointer"
                title="Inspect =SUM formula"
              >
                <Sigma className="w-4 h-4" />
              </button>
              <span className="h-4 w-px bg-[var(--sc-border)]" />
              <button
                type="button"
                onClick={() => setCellAlign('left')}
                className={`w-8 h-8 flex items-center justify-center rounded-lg cursor-pointer ${cellAlign === 'left' ? 'bg-[var(--sc-surface-muted)] text-[var(--sc-text)]' : 'text-[var(--sc-text-muted)]'}`}
                title="Align left"
              >
                <AlignLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCellAlign('center')}
                className={`w-8 h-8 flex items-center justify-center rounded-lg cursor-pointer ${cellAlign === 'center' ? 'bg-[var(--sc-surface-muted)] text-[var(--sc-text)]' : 'text-[var(--sc-text-muted)]'}`}
                title="Align center"
              >
                <AlignCenter className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setCellAlign('right')}
                className={`w-8 h-8 flex items-center justify-center rounded-lg cursor-pointer ${cellAlign === 'right' ? 'bg-[var(--sc-surface-muted)] text-[var(--sc-text)]' : 'text-[var(--sc-text-muted)]'}`}
                title="Align right"
              >
                <AlignRight className="w-4 h-4" />
              </button>
              <span className="h-4 w-px bg-[var(--sc-border)]" />
              <button
                type="button"
                onClick={handleResetHeroSheet}
                className="inline-flex items-center gap-2 h-8 px-2 rounded-lg sc-type-caption font-medium text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] hover:bg-[var(--sc-surface-muted)] whitespace-nowrap cursor-pointer"
              >
                <Grid className="w-4 h-4" />
                Reset demo
              </button>
            </div>

            {/* Working Formula Bar */}
            <div className="flex items-center gap-2 px-4 py-2 border-b border-[var(--sc-border)] bg-[var(--sc-bg)]">
              <div className="w-12 h-8 rounded-lg bg-[var(--sc-bg-subtle)] border border-[var(--sc-border)] flex items-center justify-center font-mono sc-type-caption font-semibold text-[var(--sc-text)] shrink-0">
                {selectedRefLabel}
              </div>
              <span className="font-mono italic font-bold sc-type-caption text-[#C65D38] dark:text-[#D4724F] px-1">
                fx
              </span>
              <input
                id="hero-formula-bar"
                name="heroFormulaBar"
                type="text"
                value={formulaDraft}
                onChange={(e) => setFormulaDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    commitCellValue(selectedCell.r, selectedCell.c, formulaDraft);
                    setEditingCell(null);
                  }
                }}
                onBlur={() => commitCellValue(selectedCell.r, selectedCell.c, formulaDraft)}
                aria-label="Formula bar input"
                className={`flex-1 h-8 px-2 rounded-lg border border-transparent focus:border-[#302A27] dark:focus:border-[#B77958] bg-transparent sc-type-caption text-[var(--sc-text)] focus:outline-none ${
                  formulaDraft.startsWith('=') ? 'font-mono' : 'font-sans'
                }`}
                placeholder="Type a value or formula like =SUM(B2:B10)"
              />
              <span className="hidden sm:inline sc-type-caption text-[var(--sc-text-subtle)] whitespace-nowrap">
                Click any cell to edit
              </span>
            </div>

            {/* Real Interactive Spreadsheet Grid */}
            <div className="overflow-x-auto sc-scroll" style={{ fontSize: `${(zoomPct / 100) * 12}px` }}>
              <table className="w-full border-collapse min-w-[580px]">
                <thead>
                  <tr className="bg-[var(--sc-bg-subtle)]">
                    <th className="w-10 border-b border-r border-[var(--sc-border)] sc-type-caption font-medium text-[var(--sc-text-subtle)] py-2" />
                    {heroSheet.columns.map((col, cIdx) => (
                      <th
                        key={col.key}
                        className={`border-b border-r last:border-r-0 border-[var(--sc-border)] py-2 px-4 sc-type-caption font-semibold text-center ${
                          selectedCell.c === cIdx
                            ? 'text-[#C65D38] dark:text-[#D4724F] bg-[#302A27]/[0.06]'
                            : 'text-[var(--sc-text-muted)]'
                        }`}
                      >
                        {colIndexToLetter(cIdx)}
                      </th>
                    ))}
                  </tr>
                  <tr className="bg-[var(--sc-surface-muted)]/60">
                    <td className="border-b border-r border-[var(--sc-border)] sc-type-caption text-center text-[var(--sc-text-subtle)] py-2 tabular-nums">
                      1
                    </td>
                    {heroSheet.columns.map((col) => (
                      <td
                        key={col.key}
                        className="border-b border-r last:border-r-0 border-[var(--sc-border)] px-4 py-2 font-semibold text-[var(--sc-text)]"
                      >
                        {col.header}
                      </td>
                    ))}
                  </tr>
                </thead>
                <tbody
                  className="transition-all duration-300 ease-out"
                  style={
                    sheetDissolving
                      ? { opacity: 0, transform: 'translateY(18px) rotate(-0.6deg)', filter: 'blur(2px)' }
                      : { opacity: 1, transform: 'translateY(0) rotate(0deg)', filter: 'blur(0px)' }
                  }
                >
                  {heroSheet.rows.map((row, rIdx) => {
                    const isTotal = rIdx === heroSheet.rows.length - 1;
                    return (
                      <tr key={rIdx} className={isTotal ? 'bg-[#302A27]/[0.04]' : ''}>
                        <td
                          className={`border-b border-r border-[var(--sc-border)] sc-type-caption text-center py-2 tabular-nums select-none ${
                            selectedCell.r === rIdx
                              ? 'text-[#C65D38] dark:text-[#D4724F] font-bold bg-[#302A27]/[0.06]'
                              : 'text-[var(--sc-text-subtle)] bg-[var(--sc-bg-subtle)]/60'
                          }`}
                        >
                          {rIdx + 2}
                        </td>
                        {heroSheet.columns.map((col, cIdx) => {
                          const raw = row[cIdx] ?? '';
                          const isSelected = selectedCell.r === rIdx && selectedCell.c === cIdx;
                          const isEditing = editingCell?.r === rIdx && editingCell?.c === cIdx;
                          const computed = evaluateCellValue([heroSheet], 0, rIdx, cIdx);
                          const display = formatDisplayValue(computed, col.format, 'USD');
                          const isMatch =
                            searchQuery.trim() &&
                            display.toLowerCase().includes(searchQuery.trim().toLowerCase());

                          return (
                            <td
                              key={cIdx}
                              onClick={() => {
                                setSelectedCell({ r: rIdx, c: cIdx });
                              }}
                              onDoubleClick={() => {
                                setSelectedCell({ r: rIdx, c: cIdx });
                                setEditingCell({ r: rIdx, c: cIdx });
                              }}
                              className={`relative border-b border-r last:border-r-0 border-[var(--sc-border)] px-4 py-2 cursor-cell transition-colors ${
                                isMatch ? 'bg-amber-200/40 dark:bg-amber-500/20' : ''
                              } ${isTotal ? 'font-bold text-[var(--sc-text)]' : 'text-[var(--sc-text)]'} ${
                                cIdx === 1 || cIdx === 2 ? 'tabular-nums' : ''
                              } ${
                                cellAlign === 'center'
                                  ? 'text-center'
                                  : cellAlign === 'right' || cIdx === 1 || cIdx === 2
                                  ? 'text-right'
                                  : 'text-left'
                              }`}
                            >
                              {isEditing ? (
                                <input
                                  id={`hero-cell-${rIdx}-${cIdx}`}
                                  name={`heroCell_${rIdx}_${cIdx}`}
                                  autoFocus
                                  type="text"
                                  value={formulaDraft}
                                  onChange={(e) => setFormulaDraft(e.target.value)}
                                  onBlur={() => {
                                    commitCellValue(rIdx, cIdx, formulaDraft);
                                    setEditingCell(null);
                                  }}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      commitCellValue(rIdx, cIdx, formulaDraft);
                                      setEditingCell(null);
                                      if (rIdx < heroSheet.rows.length - 1) {
                                        setSelectedCell({ r: rIdx + 1, c: cIdx });
                                      }
                                    } else if (e.key === 'Escape') {
                                      setFormulaDraft(raw);
                                      setEditingCell(null);
                                    }
                                  }}
                                  className={`w-full bg-transparent focus:outline-none text-[var(--sc-text)] ${
                                    formulaDraft.startsWith('=') ? 'font-mono' : 'font-sans'
                                  }`}
                                />
                              ) : (
                                <span className={raw.startsWith('=') ? 'text-[#C65D38] dark:text-[#D4724F]' : ''}>
                                  {display}
                                </span>
                              )}

                              {/* Active selection ring + fill handle dot */}
                              {isSelected && (
                                <div className="absolute inset-[-1px] border-2 border-[#302A27] pointer-events-none z-10">
                                  <span className="absolute -right-1 -bottom-1 w-2 h-2 rounded-full bg-[#302A27] border border-white" />
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Bottom Sheet Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 bg-[var(--sc-bg-subtle)] border-t border-[var(--sc-border)] sc-type-caption">
              <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                <span className="inline-flex items-center gap-1.5 h-8 px-3 sm:px-4 rounded-lg bg-[var(--sc-surface)] border border-[var(--sc-border)] font-semibold text-[#C65D38] dark:text-[#D4724F] shrink-0">
                  <Table2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  Revenue
                </span>
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center gap-1.5 h-8 px-2 rounded-lg text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  <span className="sm:hidden">Add tab</span>
                  <span className="hidden sm:inline">Add tab in workspace</span>
                </button>
              </div>
              <span className="sc-type-caption text-[var(--sc-text-muted)] tabular-nums whitespace-nowrap">
                SUM(B2:B10) = ${Math.round(liveSumB2B10).toLocaleString('en-US')}
              </span>
            </div>
          </div>

        </div>
      </section>

      {/* FEATURES SECTION (#features) — Vibrant Interactive Split Showcase */}
      <section
        id="features"
        className="sc-reveal relative py-20 sm:py-28 px-4 sm:px-8 border-t border-[var(--sc-border)] bg-[var(--sc-bg)] overflow-hidden"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-12 w-[520px] h-[520px] rounded-full blur-[110px] opacity-20 dark:opacity-15"
          style={{ background: 'radial-gradient(circle, #E58C5A 0%, transparent 70%)' }}
        />

        <div className="relative z-10 max-w-[1160px] mx-auto">
          <div className="max-w-[640px] mb-12 space-y-3">
            <p className="text-[12.5px] font-semibold uppercase tracking-[0.08em] text-[#C65D38] dark:text-[#E08A68]">
              Core Capabilities
            </p>
            <h2 className="text-[30px] sm:text-[36px] font-bold tracking-[-0.03em] leading-[1.14] text-[var(--sc-text)] text-balance">
              Built like a real spreadsheet, powered by plain English.
            </h2>
            <p className="text-[15.5px] leading-[1.6] text-[var(--sc-text-muted)]">
              Pick any feature below to see how SheetCraft turns messy thoughts, spoken prompts, and raw notes into real working Excel files.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Left Interactive Feature Selector */}
            <div className="lg:col-span-6 space-y-2.5">
              {FEATURE_ROWS.map((row) => {
                const active = (expandedFeature || '01') === row.index;
                return (
                  <button
                    key={row.index}
                    type="button"
                    onClick={() => setExpandedFeature(row.index)}
                    className={`w-full text-left rounded-2xl p-4 sm:p-5 border transition-all duration-200 cursor-pointer group ${
                      active
                        ? 'bg-[var(--sc-surface)] border-[#C65D38]/55 shadow-[0_14px_34px_-22px_rgba(198,93,56,0.45)]'
                        : 'bg-transparent border-[var(--sc-border)]/70 hover:bg-[var(--sc-surface)]/70 hover:border-[var(--sc-border)]'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <span
                        className={`w-8 h-8 rounded-xl font-mono text-[12px] font-semibold flex items-center justify-center shrink-0 transition-colors ${
                          active
                            ? 'bg-[#C65D38] text-white'
                            : 'bg-[#F2EDE6] dark:bg-white/10 text-[#C65D38] dark:text-[#E08A68]'
                        }`}
                      >
                        {row.index}
                      </span>
                      <div className="flex-1 min-w-0 space-y-1">
                        <h3 className="text-[15.5px] font-semibold text-[var(--sc-text)] group-hover:text-[#C65D38] transition-colors">
                          {row.title}
                        </h3>
                        <p className="text-[13.5px] leading-[1.55] text-[var(--sc-text-muted)]">
                          {row.summary}
                        </p>
                      </div>
                    </div>
                  </button>
                );
              })}

              <div className="pt-3">
                <button
                  type="button"
                  onClick={onGetStarted}
                  className="inline-flex items-center gap-2 h-12 px-7 rounded-full bg-[#302A27] dark:bg-[#F3F0EA] text-[#FAF9F6] dark:text-[#171614] text-[14.5px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Try it free in SheetCraft
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Right Live Visual Preview Stage */}
            <div className="lg:col-span-6 lg:sticky lg:top-24">
              {(() => {
                const activeRow =
                  FEATURE_ROWS.find((r) => r.index === (expandedFeature || '01')) || FEATURE_ROWS[0];
                return (
                  <div className="rounded-[26px] border border-[#E2DDD4] dark:border-[#3A352F] bg-gradient-to-br from-[#FFFFFF] via-[#FAF7F2] to-[#F4ECE3] dark:from-[#22201D] dark:via-[#1C1A17] dark:to-[#241E1A] p-6 sm:p-8 shadow-[0_26px_70px_-34px_rgba(198,93,56,0.34)] min-h-[380px] flex flex-col justify-between">
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeRow.index}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                        className="space-y-6"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-2 text-[12px] font-mono font-semibold text-[#C65D38] dark:text-[#E08A68]">
                            FEATURE {activeRow.index}
                          </span>
                          <span className="text-[12px] font-medium text-[var(--sc-text-muted)]">
                            Live preview
                          </span>
                        </div>

                        <div className="space-y-2">
                          <h3 className="text-[22px] sm:text-[24px] font-bold tracking-[-0.025em] text-[var(--sc-text)] leading-[1.2]">
                            {activeRow.title}
                          </h3>
                          <p className="text-[14.5px] leading-[1.6] text-[var(--sc-text-muted)]">
                            {activeRow.detail}
                          </p>
                        </div>

                        {/* Contextual mini interactive card per feature */}
                        {activeRow.index === '01' && (
                          <div className="rounded-2xl bg-[var(--sc-surface)] border border-[var(--sc-border)] p-4 space-y-3 shadow-sm">
                            <div className="text-[12.5px] text-[var(--sc-text-muted)]">
                              “Build a monthly budget with income, rent, food, and totals”
                            </div>
                            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[var(--sc-border)] text-[12.5px]">
                              <div className="font-semibold text-[var(--sc-text)]">Category</div>
                              <div className="font-semibold text-[var(--sc-text)] text-right">Planned</div>
                              <div className="font-semibold text-[#C65D38] text-right">Formula</div>
                              <div>Rent</div>
                              <div className="text-right tabular-nums">$1,200</div>
                              <div className="text-right font-mono text-[11.5px] text-[#C65D38]">=B2</div>
                              <div>Groceries</div>
                              <div className="text-right tabular-nums">$420</div>
                              <div className="text-right font-mono text-[11.5px] text-[#C65D38]">=B3</div>
                              <div className="font-bold">Total</div>
                              <div className="text-right font-bold tabular-nums">$1,620</div>
                              <div className="text-right font-mono text-[11.5px] text-[#C65D38]">=SUM(B2:B3)</div>
                            </div>
                          </div>
                        )}

                        {activeRow.index === '02' && (
                          <div className="rounded-2xl bg-[var(--sc-surface)] border border-[var(--sc-border)] p-4 space-y-3 shadow-sm">
                            <div className="flex items-center justify-between text-[12px] text-[var(--sc-text-muted)]">
                              <span className="font-mono font-semibold text-[#C65D38]">fx</span>
                              <span>Real-time recalculation</span>
                            </div>
                            <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#171614] border border-[var(--sc-border)] px-3.5 py-2.5 font-mono text-[13px] text-[var(--sc-text)]">
                              =SUM(B2:B10) - SUM(C2:C10)
                            </div>
                            <div className="flex items-center justify-between pt-1">
                              <span className="text-[13px] text-[var(--sc-text-muted)]">Net Profit</span>
                              <span className="text-[22px] font-bold tabular-nums text-[#C65D38]">
                                ${Math.round(liveSumB2B10).toLocaleString('en-US')}
                              </span>
                            </div>
                          </div>
                        )}

                        {activeRow.index === '03' && (
                          <div className="rounded-2xl bg-[var(--sc-surface)] border border-[var(--sc-border)] p-4 space-y-3 shadow-sm">
                            <div className="text-[12px] font-medium text-[var(--sc-text-muted)]">
                              Messy note saved in Data Bump
                            </div>
                            <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#171614] p-3 text-[12.5px] text-[var(--sc-text-muted)] leading-relaxed">
                              rahul paid 450 mon, maya 600 tue, sam 320 wed...
                            </div>
                            <div className="flex items-center gap-2 text-[12px] font-semibold text-[#C65D38]">
                              <ArrowRight className="w-3.5 h-3.5" />
                              Formatted into a clean 3-column table with total = $1,370
                            </div>
                          </div>
                        )}

                        {activeRow.index === '04' && (
                          <div className="rounded-2xl bg-[var(--sc-surface)] border border-[var(--sc-border)] p-4 space-y-3 shadow-sm">
                            <div className="flex items-center justify-between">
                              <span className="text-[13px] font-semibold text-[var(--sc-text)]">
                                Share workbook
                              </span>
                              <span className="text-[12px] font-mono text-[#C65D38]">@maya</span>
                            </div>
                            <div className="flex items-center gap-2 text-[12.5px] text-[var(--sc-text-muted)]">
                              <Users className="w-4 h-4 text-[#C65D38]" />
                              Send directly by name or handle — no messy email attachments.
                            </div>
                          </div>
                        )}

                        {activeRow.index === '05' && (
                          <div className="rounded-2xl bg-[var(--sc-surface)] border border-[var(--sc-border)] p-4 flex items-center justify-between gap-4 shadow-sm">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-11 h-11 rounded-xl bg-[#C65D38]/12 text-[#C65D38] flex items-center justify-center shrink-0">
                                <FileSpreadsheet className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-[13.5px] font-semibold text-[var(--sc-text)] truncate">
                                  Q4_Financial_Model.xlsx
                                </div>
                                <div className="text-[12px] text-[var(--sc-text-muted)]">
                                  3 tabs · Live formulas preserved
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={handleDownloadHeroXlsx}
                              className="h-9 px-3.5 rounded-full bg-[#C65D38] text-white text-[12px] font-semibold inline-flex items-center gap-1.5 shrink-0 hover:bg-[#B2512F] cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5" />
                              Sample
                            </button>
                          </div>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      </section>

      {/* MULTI-TAB LIVE TABLET PREVIEW (#about) — Bento grid + bending photozoom + magnetic tabs */}
      <section id="about" className="bg-[var(--sc-bg-subtle)] border-t border-[var(--sc-border)]">
        <div className="max-w-[1160px] mx-auto px-4 sm:px-8 pt-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            {[
              { step: '01', title: 'Describe or paste messy notes', desc: 'Type what you need or save rough lists, bills, or files into Data Bump and let ore organize them.' },
              { step: '02', title: 'Review multi-tab structure', desc: 'SheetCraft builds linked sheets with clean headers, numeric formatting, and live formulas ready for inspection.' },
              { step: '03', title: 'Share or export .xlsx', desc: 'Save to your cloud workspace, send to teammates by name or @username, or download a real binary Excel file preserving formulas and column widths.' },
            ].map((item, idx) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.38, delay: idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                className="border-t border-[var(--sc-border)] pt-5 flex flex-col gap-2"
              >
                <div className="sc-type-caption font-mono font-medium text-[#C65D38] dark:text-[#D4724F] tabular-nums">
                  {item.step}
                </div>
                <h3 className="sc-font-heading sc-type-body font-semibold text-[var(--sc-text)]">{item.title}</h3>
                <p className="sc-type-caption text-[var(--sc-text-muted)] leading-relaxed">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>

        <ScrollExpansionTablet
          leftWord="Build & Analyze."
          rightWord="Automate."
          eyebrow="Animated Tablet Preview"
          subtitle="Scroll smoothly to expand the multi-tab SheetCraft workbook"
        >
          <div className="sc-bend-zoom bg-[var(--sc-surface)] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-b border-[var(--sc-border)]">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-[#C65D38]" />
                <span className="sc-type-caption font-semibold text-[var(--sc-text)]">{previewWorkbook.filename}</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewExpanded((v) => !v)}
                  className="h-8 px-4 rounded-full border border-[var(--sc-border)] sc-type-caption font-medium text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] cursor-pointer"
                >
                  {previewExpanded ? 'Compact view' : 'Expand view'}
                </button>
                <button
                  type="button"
                  onClick={() => onUseTemplate(STARTER_TEMPLATES[0])}
                  className="h-8 px-4 rounded-full bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] sc-type-caption font-semibold hover:opacity-90 cursor-pointer"
                >
                  Open in editor
                </button>
              </div>
            </div>

            <div className="overflow-x-auto sc-scroll">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={`${previewTab}-${previewExpanded}`}
                  initial={{ opacity: 0, x: 18, filter: 'blur(5px)' }}
                  animate={{ opacity: 1, x: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, x: -18, filter: 'blur(5px)' }}
                  transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                >
                  <table className="w-full sc-type-caption border-collapse min-w-[560px]">
                    <thead>
                      <tr className="bg-[var(--sc-bg-subtle)]">
                        {previewWorkbook.sheets[previewTab].columns.map((col) => (
                          <th
                            key={col.key}
                            className="px-4 py-2 text-left font-semibold text-[var(--sc-text)] border-b border-r last:border-r-0 border-[var(--sc-border)]"
                          >
                            {col.header}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {previewWorkbook.sheets[previewTab].rows
                        .slice(0, previewExpanded ? 20 : 5)
                        .map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-[var(--sc-bg-subtle)]/50">
                            {previewWorkbook.sheets[previewTab].columns.map((col, cIdx) => {
                              const raw = row[cIdx] ?? '';
                              const isFormula = raw.startsWith('=');
                              const val = evaluateCellValue(previewWorkbook.sheets, previewTab, rIdx, cIdx);
                              return (
                                <td
                                  key={cIdx}
                                  className={`px-4 py-2 border-b border-r last:border-r-0 border-[var(--sc-border)] tabular-nums ${
                                    isFormula ? 'font-mono text-[#C65D38] dark:text-[#D4724F]' : 'text-[var(--sc-text)]'
                                  }`}
                                >
                                  {formatDisplayValue(val, col.format, 'USD')}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="flex items-center justify-between gap-2 px-4 py-2 bg-[var(--sc-bg-subtle)] border-t border-[var(--sc-border)] overflow-x-auto">
              <MagneticPillSlider
                layoutId="preview-magnetic-tab"
                items={previewWorkbook.sheets.map((s, idx) => ({ id: String(idx), label: s.name }))}
                activeId={String(previewTab)}
                onSelect={(id) => setPreviewTab(Number(id))}
              />
            </div>
          </div>
        </ScrollExpansionTablet>
      </section>

      {/* TEMPLATES 3D COVERFLOW CAROUSEL (#docs) — 3 sizes max: 32px / 16px / 12px */}
      <section id="docs" className="sc-reveal py-16 sm:py-24 px-4 sm:px-8 border-t border-[var(--sc-border)]">
        <div className="max-w-[1160px] mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div className="flex flex-col gap-2">
              <p className="sc-type-caption font-semibold text-[#C65D38] dark:text-[#D4724F]">Starter Structures & Docs</p>
              <h2 className="sc-type-heading font-bold text-[var(--sc-text)]">
                Launch faster with proven templates.
              </h2>
            </div>
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 sc-type-body font-semibold text-[#C65D38] dark:text-[#D4724F] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              Explore full catalog
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <CoverflowCarousel slides={templateSlides} />
        </div>
      </section>

      {/* PRICING SECTION (#pricing) */}
      <section id="pricing" className="sc-reveal py-16 sm:py-24 px-4 sm:px-8 bg-[var(--sc-bg-subtle)] border-t border-[var(--sc-border)]">
        <div className="max-w-[1160px] mx-auto">
          <PricingSection
            plans={SHEETCRAFT_PRICING_PLANS}
            title="Start free, upgrade whenever your sheets grow."
            description="All pricing is shown strictly in USD with zero external payment gateway redirects."
            onSelectPlan={(plan, cycle) => onSelectPlan(plan, cycle)}
            onOpenSupport={onOpenSupport}
            onOpenPrivacy={onOpenPrivacy}
          />
        </div>
      </section>

      {/* FAQ SECTION (#faq) — Editorial Asymmetric Split */}
      <section id="faq" className="sc-reveal py-20 sm:py-28 px-4 sm:px-8 border-t border-[var(--sc-border)] bg-[var(--sc-bg)]">
        <div className="max-w-[1160px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
            <h2 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] leading-[1.12] text-[var(--sc-text)]">
              Questions
            </h2>
            <p className="text-[14.5px] leading-[1.6] text-[var(--sc-text-muted)] max-w-[30ch]">
              Short answers on exports, voice mode, privacy, and how SheetCraft fits into your workflow.
            </p>
            <button
              type="button"
              onClick={onOpenSupport}
              className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-[#C65D38] dark:text-[#E08A68] hover:underline cursor-pointer pt-1"
            >
              Ask something else
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="lg:col-span-8 divide-y divide-[var(--sc-border)] border-t border-[var(--sc-border)]">
            {LANDING_FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="w-full py-5 flex items-start justify-between gap-6 text-left cursor-pointer group"
                  >
                    <span className="text-[16px] font-semibold text-[var(--sc-text)] group-hover:text-[#C65D38] transition-colors leading-[1.35]">
                      {item.q}
                    </span>
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 text-[18px] leading-none font-normal shrink-0 transition-colors ${
                        isOpen ? 'text-[#C65D38]' : 'text-[var(--sc-text-muted)]'
                      }`}
                    >
                      {isOpen ? '−' : '+'}
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                        className="overflow-hidden"
                      >
                        <p className="pb-5 text-[14.5px] leading-[1.65] text-[var(--sc-text-muted)] max-w-[60ch]">
                          {item.a}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* CLEAR FINAL CALL TO ACTION */}
      <section className="py-16 sm:py-20 px-4 sm:px-8 border-t border-[var(--sc-border)] bg-[var(--sc-bg-subtle)]">
        <div className="max-w-[780px] mx-auto text-center space-y-5">
          <h2 className="text-[28px] sm:text-[34px] font-bold tracking-[-0.03em] leading-[1.15] text-[var(--sc-text)] text-balance">
            Ready to build your next spreadsheet in seconds?
          </h2>
          <p className="text-[15px] text-[var(--sc-text-muted)] max-w-[52ch] mx-auto">
            Type or speak to ore, organize messy notes with Data Bump, and export real Excel files with live formulas.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 h-12 px-7 rounded-full bg-[#C65D38] hover:bg-[#B2512F] text-white text-[15px] font-semibold transition-colors cursor-pointer"
            >
              {isAuthenticated ? 'Open Workspace' : 'Start Free with SheetCraft'}
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onOpenSupport}
              className="inline-flex items-center gap-2 h-12 px-6 rounded-full border border-[var(--sc-border)] bg-[var(--sc-surface)] text-[var(--sc-text)] text-[14.5px] font-semibold hover:bg-[var(--sc-bg)] transition-colors cursor-pointer"
            >
              Ask a Question
            </button>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <Footerdemo
        isDarkMode={theme === 'dark'}
        onToggleDarkMode={onToggleTheme}
        onNavigateSection={scrollToSection}
        onOpenSupport={onOpenSupport}
        onOpenPrivacy={onOpenPrivacy}
        onSignIn={onSignIn}
        onToast={onToast}
      />

      {/* INTERACTIVE WATCH DEMO MODAL — Clean Editorial Step-Through */}
      <AnimatePresence>
        {demoOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#171614]/55 backdrop-blur-[4px]"
            onClick={() => setDemoOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="SheetCraft walkthrough"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[720px] rounded-[24px] border border-[var(--sc-border)] bg-[var(--sc-surface)] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--sc-border)]">
                <div className="flex items-center gap-2.5">
                  <SheetCraftLogo size={20} className="text-[var(--sc-text)]" />
                  <h3 className="text-[15.5px] font-semibold tracking-[-0.015em] text-[var(--sc-text)]">
                    See SheetCraft in 3 steps
                  </h3>
                  {demoSimulating && <DotMatrixLoader className="ml-1" />}
                </div>
                <button
                  type="button"
                  onClick={() => setDemoOpen(false)}
                  aria-label="Close walkthrough"
                  className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--sc-text-muted)] hover:bg-[var(--sc-bg-subtle)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12">
                {/* Step selector rail */}
                <div className="sm:col-span-5 divide-y divide-[var(--sc-border)] sm:border-r border-b sm:border-b-0 border-[var(--sc-border)]">
                  {[
                    {
                      num: '01',
                      title: 'Speak or type naturally',
                      desc: 'Describe the sheet you want, or paste messy notes into Data Bump.',
                    },
                    {
                      num: '02',
                      title: 'Real formulas wire up',
                      desc: 'Every total, average, and lookup calculates immediately in place.',
                    },
                    {
                      num: '03',
                      title: 'Export real Excel',
                      desc: 'Download binary .xlsx files preserving widths, borders, and formulas.',
                    },
                  ].map((s, idx) => {
                    const active = demoStep === idx;
                    return (
                      <button
                        key={s.num}
                        type="button"
                        onClick={() => setDemoStep(idx)}
                        className={`w-full text-left px-5 py-4 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#FAF7F2] dark:bg-white/[0.05]'
                            : 'hover:bg-[var(--sc-bg-subtle)]/60'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`font-mono text-[11.5px] font-semibold mt-0.5 ${
                              active ? 'text-[#C65D38]' : 'text-[var(--sc-text-subtle)]'
                            }`}
                          >
                            {s.num}
                          </span>
                          <div className="space-y-0.5">
                            <div
                              className={`text-[14px] font-semibold ${
                                active ? 'text-[var(--sc-text)]' : 'text-[var(--sc-text-muted)]'
                              }`}
                            >
                              {s.title}
                            </div>
                            <p className="text-[12.5px] leading-[1.45] text-[var(--sc-text-muted)]">
                              {s.desc}
                            </p>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Right live visual stage */}
                <div className="sm:col-span-7 p-6 bg-[var(--sc-bg-subtle)]/55 flex flex-col justify-between gap-6">
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={demoStep}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4"
                    >
                      {demoStep === 0 && (
                        <>
                          <div className="text-[12px] font-mono text-[#C65D38]">PROMPT</div>
                          <p className="text-[16px] leading-[1.5] font-medium text-[var(--sc-text)]">
                            “Build a monthly budget with rent, groceries, travel, and automatic savings total.”
                          </p>
                          <div className="text-[12.5px] text-[var(--sc-text-muted)] pt-2 border-t border-[var(--sc-border)]">
                            Works with voice right above the prompt box — zero clunky recording screens.
                          </div>
                        </>
                      )}

                      {demoStep === 1 && (
                        <>
                          <div className="text-[12px] font-mono text-[#C65D38]">LIVE FORMULA</div>
                          <div className="font-mono text-[14px] py-2.5 border-y border-[var(--sc-border)] text-[var(--sc-text)]">
                            =SUM(B2:B10)
                          </div>
                          <div className="flex items-baseline justify-between">
                            <span className="text-[13px] text-[var(--sc-text-muted)]">Hero sheet live total</span>
                            <span className="text-[24px] font-bold tabular-nums text-[var(--sc-text)]">
                              ${Math.round(liveSumB2B10).toLocaleString('en-US')}
                            </span>
                          </div>
                        </>
                      )}

                      {demoStep === 2 && (
                        <>
                          <div className="text-[12px] font-mono text-[#C65D38]">EXPORT</div>
                          <div className="text-[16px] font-semibold text-[var(--sc-text)]">
                            Q4_Revenue_Tracker.xlsx
                          </div>
                          <p className="text-[13px] leading-[1.55] text-[var(--sc-text-muted)]">
                            Opens cleanly in Excel, Google Sheets, and Apple Numbers with every formula live.
                          </p>
                          <button
                            type="button"
                            onClick={handleDownloadHeroXlsx}
                            className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#C65D38] hover:underline cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                            Download sample .xlsx
                          </button>
                        </>
                      )}
                    </motion.div>
                  </AnimatePresence>

                  <div className="flex items-center justify-between pt-4 border-t border-[var(--sc-border)]">
                    <span className="text-[12px] text-[var(--sc-text-muted)]">
                      Tip: Double-click any cell on the hero sheet to edit live.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setDemoOpen(false);
                        onGetStarted();
                      }}
                      className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#302A27] dark:bg-[#F3F0EA] text-[#FAF9F6] dark:text-[#171614] text-[12.5px] font-semibold shrink-0 hover:opacity-90 cursor-pointer"
                    >
                      Open app
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
