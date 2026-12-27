import { useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Check,
  Copy,
  FileSpreadsheet,
  Paperclip,
  RefreshCw,
  Send,
  Sigma,
  X,
  Zap,
} from 'lucide-react';
import type {
  ActivityLogEntry,
  DataDumpItem,
  UserProfile,
  Workbook,
  WorkbookProject,
} from '../types/sheetcraft';
import type { AiToolTab } from '../components/AppShell';
import { OreAssistantIcon, OreLoader, OreSymbol, OreWordmark } from '../components/ui/OreLogo';
import { evaluateCellValue } from '../lib/formulaEngine';

interface AiMakerPageProps {
  user: UserProfile;
  activeTool: AiToolTab;
  onToolChange: (tool: AiToolTab) => void;
  projects: WorkbookProject[];
  activeWorkbook: Workbook;
  onWorkbookReady: (wb: Workbook) => void;
  onSaveDataDump: (
    title: string,
    rawContent: string,
    sourceType: DataDumpItem['sourceType'],
    instruction?: string
  ) => Promise<void>;
  onLogActivity: (entry: {
    type: ActivityLogEntry['type'];
    title: string;
    detail: string;
    targetName?: string;
  }) => void;
  onToast: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

const TOOL_TABS: { id: AiToolTab; label: string; icon: typeof FileSpreadsheet }[] = [
  { id: 'maker', label: 'AI Spreadsheet Maker', icon: FileSpreadsheet },
  { id: 'analyst', label: 'AI Data Analyst', icon: BarChart3 },
  { id: 'formula', label: 'Formula Generator', icon: Sigma },
  { id: 'charts', label: 'Chart Builder', icon: BarChart3 },
  { id: 'clean', label: 'Data Cleaning', icon: RefreshCw },
  { id: 'automations', label: 'Automations', icon: Zap },
];

const EXAMPLE_PROMPTS = [
  'Monthly Expense Tracker',
  'Student Attendance',
  'Employee Payroll',
  'Inventory Management',
  'Sales Performance',
  'Project Tracker',
];

const CLEANING_STEPS = [
  { id: 'dedup', label: 'Remove Duplicates' },
  { id: 'missing', label: 'Fill Missing Values' },
  { id: 'dates', label: 'Standardize Dates' },
  { id: 'trim', label: 'Trim Text' },
  { id: 'format', label: 'Fix Formatting' },
];

export function AiMakerPage({
  user,
  activeTool,
  onToolChange,
  projects,
  activeWorkbook,
  onWorkbookReady,
  onSaveDataDump,
  onLogActivity,
  onToast,
}: AiMakerPageProps) {
  const fileRef = useRef<HTMLInputElement>(null);

  const [prompt, setPrompt] = useState('');
  const [attachedName, setAttachedName] = useState('');
  const [attachedText, setAttachedText] = useState('');
  const [rawData, setRawData] = useState('');
  const [analystPrompt, setAnalystPrompt] = useState('');
  const [analystWorkbook, setAnalystWorkbook] = useState<Workbook | null>(null);
  const [formulaPrompt, setFormulaPrompt] = useState('');
  const [generatedFormula, setGeneratedFormula] = useState<{
    formula: string;
    explanation: string;
    workbook: Workbook;
  } | null>(null);
  const [copiedFormula, setCopiedFormula] = useState(false);

  const [selectedProjId, setSelectedProjId] = useState<string>(projects[0]?.id || '');
  const [chartType, setChartType] = useState<'bar' | 'horizontal'>('bar');
  const [chartTitle, setChartTitle] = useState('Overview');
  const [checkedCleaners, setCheckedCleaners] = useState<string[]>(['dedup', 'missing', 'dates', 'trim', 'format']);
  const [loading, setLoading] = useState(false);

  const selectedWorkbook: Workbook = useMemo(() => {
    const found = projects.find((p) => p.id === selectedProjId);
    if (found) {
      return {
        title: found.title,
        filename: found.filename,
        category: found.category,
        summary: found.summary,
        sheets: found.sheets,
      };
    }
    return activeWorkbook;
  }, [projects, selectedProjId, activeWorkbook]);

  // Real chart data derived directly from chosen workbook
  const chartSource = analystWorkbook || selectedWorkbook;
  const chartPreview = useMemo(() => {
    const sheet = chartSource.sheets[0];
    if (!sheet || sheet.columns.length < 2) return [];
    const numColIdx = sheet.columns.findIndex(
      (c, i) => i > 0 && (c.format === 'currency' || c.format === 'number' || c.format === 'percent')
    );
    const valIdx = numColIdx >= 0 ? numColIdx : 1;
    const pts = sheet.rows
      .slice(0, 7)
      .map((row, rIdx) => {
        const label = row[0] || `Row ${rIdx + 1}`;
        const raw = row[valIdx] ?? '';
        const evalVal = raw.startsWith('=')
          ? evaluateCellValue(chartSource.sheets, 0, rIdx, valIdx)
          : parseFloat(String(raw).replace(/[^0-9.-]/g, ''));
        return {
          label,
          value: typeof evalVal === 'number' && Number.isFinite(evalVal) ? Math.max(0, evalVal) : 0,
        };
      })
      .filter((p) => p.value > 0 && !p.label.toLowerCase().startsWith('total'));
    const maxVal = Math.max(...pts.map((p) => p.value), 1);
    return pts.map((p) => ({ ...p, pct: Math.max(10, Math.round((p.value / maxVal) * 100)) }));
  }, [chartSource]);

  const chartTotal = useMemo(
    () => chartPreview.reduce((sum, pt) => sum + pt.value, 0),
    [chartPreview]
  );

  // Live cleaning preview rows from pasted rawData OR selected workbook
  const previewRows = useMemo(() => {
    if (rawData.trim()) {
      const lines = rawData
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .slice(0, 5);
      const sep = lines[0]?.includes('\t') ? '\t' : ',';
      return lines.map((l) => l.split(sep).map((c) => c.trim()));
    }
    const sheet = selectedWorkbook.sheets[0];
    if (!sheet) return [];
    return [
      sheet.columns.slice(0, 3).map((c) => c.header),
      ...sheet.rows.slice(0, 4).map((r) => r.slice(0, 3)),
    ];
  }, [rawData, selectedWorkbook]);

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onToast('error', 'File too large', 'Please attach files under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result || '');
      if (activeTool === 'clean' || activeTool === 'analyst') {
        setRawData(content);
      } else {
        setAttachedName(file.name);
        setAttachedText(content);
      }
      onToast('info', 'File loaded', file.name);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleGenerate = async () => {
    if (prompt.trim().length < 3) {
      onToast('error', 'Enter a prompt', 'Describe the spreadsheet you want to build.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/spreadsheets/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          attachedData: attachedText || undefined,
          attachedFilename: attachedName || undefined,
          maxSheets: user.plan === 'premium' ? 8 : 3,
          currency: user.defaultCurrency || 'USD',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Generation failed.');
      onLogActivity({
        type: 'ai_generated',
        title: 'AI spreadsheet generated',
        detail: `${data.workbook.sheets?.length || 1} tabs created`,
        targetName: data.workbook.title,
      });
      onToast('success', 'Spreadsheet ready', `Opened ${data.workbook.title} in Sheet Editor.`);
      onWorkbookReady(data.workbook);
    } catch (err: unknown) {
      onToast('error', 'Generation failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCleanData = async () => {
    const sourceText = rawData.trim();
    if (sourceText.length < 5) {
      onToast('error', 'Paste or attach data first', 'Provide raw CSV or text rows to clean.');
      return;
    }
    const rules = CLEANING_STEPS.filter((s) => checkedCleaners.includes(s.id))
      .map((s) => s.label)
      .join(', ');
    setLoading(true);
    try {
      const res = await fetch('/api/spreadsheets/analyze-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawData: sourceText,
          instruction: `Apply these cleaning rules: ${rules || 'Clean and standardize columns'}. Return formatted Excel tabs with summary totals.`,
          currency: user.defaultCurrency || 'USD',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Cleaning failed.');
      await onSaveDataDump(
        data.workbook.title || 'Cleaned Dataset',
        sourceText,
        sourceText.includes(',') ? 'csv' : 'text',
        rules
      ).catch(() => {});
      onLogActivity({
        type: 'data_cleaned',
        title: 'Data cleaned',
        detail: `${data.workbook.sheets?.[0]?.rows?.length || 0} rows processed`,
        targetName: data.workbook.title,
      });
      onToast('success', 'Data cleaned', `Opened ${data.workbook.title} in Sheet Editor.`);
      onWorkbookReady(data.workbook);
    } catch (err: unknown) {
      onToast('error', 'Cleaning failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeQuestion = async () => {
    const q = analystPrompt.trim();
    if (!q) {
      onToast('error', 'Ask a question', 'Describe what insight you want from your data.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/spreadsheets/modify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction: q,
          workbook: selectedWorkbook,
          maxSheets: user.plan === 'premium' ? 8 : 3,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Analysis failed.');
      setAnalystWorkbook(data.workbook);
      onLogActivity({
        type: 'ai_generated',
        title: 'AI data analysis run',
        detail: q.slice(0, 70),
        targetName: data.workbook.title,
      });
      onToast('success', 'Analysis complete', 'Updated chart and summary below.');
    } catch (err: unknown) {
      onToast('error', 'Analysis failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateFormula = async () => {
    const q = formulaPrompt.trim();
    if (q.length < 3) {
      onToast('error', 'Describe what to calculate', 'e.g. Get the total sales for Kathmandu.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/spreadsheets/modify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction: `Add the requested Excel formula clearly: ${q}`,
          workbook: selectedWorkbook,
          maxSheets: user.plan === 'premium' ? 8 : 3,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Formula generation failed.');
      const wb: Workbook = data.workbook;
      let foundFormula = '=SUM(B2:B10)';
      for (const s of wb.sheets || []) {
        for (const row of s.rows || []) {
          for (const cell of row) {
            if (typeof cell === 'string' && cell.startsWith('=')) {
              foundFormula = cell;
            }
          }
        }
      }
      setGeneratedFormula({
        formula: foundFormula,
        explanation: wb.summary || `Updated ${wb.title} with live Excel formula.`,
        workbook: wb,
      });
      onLogActivity({
        type: 'formula_generated',
        title: 'Formula generated',
        detail: foundFormula,
        targetName: wb.title,
      });
      onToast('success', 'Formula ready', foundFormula);
    } catch (err: unknown) {
      onToast('error', 'Could not generate formula', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggleCleaner = (id: string) => {
    setCheckedCleaners((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <div className="max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h1 className="text-[24px] font-bold tracking-tight text-[#252422] dark:text-white">
              {TOOL_TABS.find((t) => t.id === activeTool)?.label || 'AI Workspace Tools'}
            </h1>
            <span className="h-5 w-px bg-[#E5DDD2] dark:bg-[#3F3A36]" aria-hidden="true" />
            <OreWordmark size={18} />
          </div>
          <p className="text-[13px] text-[#77746F]">
            Powered by <span className="font-medium text-[#292725] dark:text-[#FAF8F4]">ore</span> — built for SheetCraft spreadsheets.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {TOOL_TABS.map((t) => {
            const Icon = t.icon;
            const active = activeTool === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onToolChange(t.id)}
                className={`h-8 px-3 rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--sc-primary)] text-[var(--sc-primary-ink)]'
                    : 'border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] text-[#66625D] dark:text-[var(--sc-text-muted)] hover:text-[#252422] dark:hover:text-white'
                }`}
              >
                {t.id === 'maker' || t.id === 'analyst' ? (
                  <OreSymbol size={14} variant={active ? 'monochrome' : 'brand'} />
                ) : (
                  <Icon className="w-3.5 h-3.5" />
                )}
                <span className="hidden sm:inline">{t.label.replace('AI ', '')}</span>
              </button>
            );
          })}
        </div>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept=".csv,.tsv,.txt,.json"
        onChange={handleFileAttach}
        className="hidden"
      />

      {/* #3 AI Spreadsheet Maker — Ore Prompt Box & Preview */}
      {activeTool === 'maker' && (
        <div className="rounded-xl border border-[#E5DDD2] dark:border-[#3F3A36] bg-[#FAF8F4] dark:bg-[#1E1C1A] p-6 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-8 space-y-3">
              <div className="flex items-center gap-2.5">
                <OreAssistantIcon size="md" />
                <div>
                  <h2 className="text-[16px] font-semibold text-[#292725] dark:text-[#FAF8F4]">
                    Describe the spreadsheet you want to create.
                  </h2>
                  <p className="text-[12px] text-[#6B645D] dark:text-[#C8C0B7]">
                    Ask ore to design tabs, formulas, and clean formatting.
                  </p>
                </div>
              </div>
              <textarea
                rows={4}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Create a student attendance tracker with student names, IDs, and attendance percentage..."
                className="w-full rounded-xl border border-[#E5DDD2] dark:border-[#3F3A36] bg-white dark:bg-[#292725] px-4 py-3 text-[13px] text-[#292725] dark:text-[#FAF8F4] placeholder:text-[#8E867D] focus:outline-none focus:border-[#C76542] resize-none"
              />
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGenerate}
                  className="h-10 px-5 rounded-lg bg-[#292725] dark:bg-[#C76542] hover:bg-[#1E1C1A] dark:hover:bg-[#B85938] text-[#FAF8F4] text-[13px] font-semibold inline-flex items-center gap-2 disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {loading ? <OreLoader size={16} /> : <OreSymbol size={16} tone="light" />}
                  {loading ? 'ore is building...' : 'Generate with ore'}
                  {!loading && <ArrowRight className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="h-10 px-3.5 rounded-lg border border-[#DDD4C8] dark:border-[#4A443F] bg-white/70 dark:bg-[#292725] text-[12px] text-[#5D564F] dark:text-[#D5CEC6] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Paperclip className="w-3.5 h-3.5" />
                  {attachedName || 'Attach CSV / TXT'}
                </button>
                {attachedName && (
                  <button
                    type="button"
                    onClick={() => {
                      setAttachedName('');
                      setAttachedText('');
                    }}
                    className="w-8 h-8 flex items-center justify-center text-[#77746F] hover:text-red-600 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Generated spreadsheet preview card stamped with Ore identity */}
            <div className="hidden lg:flex lg:col-span-4 justify-center">
              <div className="w-[224px] rounded-xl border border-[#E5DDD2] dark:border-[#3F3A36] bg-white dark:bg-[#292725] p-3.5 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <OreSymbol size={15} />
                    <span className="text-[11px] font-semibold text-[#292725] dark:text-[#FAF8F4]">
                      Generated Preview
                    </span>
                  </div>
                  <span className="text-[10px] font-medium lowercase tracking-[-0.02em] text-[#B77A56]">
                    {loading ? 'drafting' : 'ore'}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {Array.from({ length: 12 }).map((_, idx) => (
                    <div
                      key={idx}
                      className={`h-5 rounded transition-colors ${
                        idx < 3
                          ? 'bg-[#292725]/12 dark:bg-[#FAF8F4]/15'
                          : idx === 5 || idx === 11
                          ? 'bg-[#C76542]/22'
                          : idx === 8
                          ? 'bg-[#B77A56]/20'
                          : 'bg-[#FAF8F4] dark:bg-white/5 border border-[#ECE6DE] dark:border-white/10'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between pt-0.5 text-[10px] text-[#7D756C] dark:text-[#B8B0A6]">
                  <span>Live formulas</span>
                  <span className="font-mono text-[#C76542]">=SUM(...)</span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E8E5DF] dark:border-[var(--sc-border)] space-y-2.5">
            <p className="text-[12px] font-medium text-[#77746F]">Example prompts:</p>
            <div className="flex flex-wrap gap-2">
              {EXAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setPrompt(`Create a comprehensive ${sample} spreadsheet with live Excel formulas and a summary section.`)}
                  className="h-8 px-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-[#FAF9F6] dark:bg-[var(--sc-bg)] hover:border-[#302A27] dark:border-[#B77958]/50 text-[12px] text-[#66625D] dark:text-[var(--sc-text-muted)] hover:text-[#252422] dark:hover:text-white transition-colors cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* #6 AI Data Analyst */}
      {activeTool === 'analyst' && (
        <div className="rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-[#C65D38]" />
              <select
                value={selectedProjId}
                onChange={(e) => {
                  setSelectedProjId(e.target.value);
                  setAnalystWorkbook(null);
                }}
                className="h-8 px-2.5 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-[#FAF9F6] dark:bg-[var(--sc-bg)] text-[12px] text-[#252422] dark:text-white"
              >
                {projects.length === 0 && <option value="">{activeWorkbook.title}</option>}
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={() => {
                setAnalystWorkbook(null);
                setAnalystPrompt('');
              }}
              className="h-8 px-3 rounded-lg bg-[#F2EDE6] dark:bg-white/10 text-[#252422] dark:text-[#F3F0EA] text-[12px] font-medium cursor-pointer"
            >
              New Analysis →
            </button>
          </div>

          <div className="rounded-xl border border-[#E5DDD2] dark:border-[#3F3A36] bg-[#FAF8F4] dark:bg-[#1E1C1A] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <OreAssistantIcon size="sm" />
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold lowercase tracking-[-0.02em] text-[#C76542]">
                    ore analyst
                  </div>
                  <p className="text-[13px] font-semibold text-[#292725] dark:text-[#FAF8F4]">
                    {loading
                      ? 'Analyzing your spreadsheet rows...'
                      : analystWorkbook?.summary || `Overview for ${chartSource.title}:`}
                  </p>
                </div>
              </div>
              <span className="text-[12px] font-semibold text-[#292725] dark:text-[#FAF8F4] tabular-nums shrink-0">
                Total: {chartTotal.toLocaleString(undefined, { maximumFractionDigits: 1 })}
              </span>
            </div>

            {loading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2.5">
                <OreLoader size={28} />
                <span className="text-[12px] text-[#6B645D] dark:text-[#C8C0B7]">
                  ore is reviewing your sheet...
                </span>
              </div>
            ) : chartPreview.length === 0 ? (
              <p className="py-10 text-center text-[12px] text-[#6B645D] dark:text-[#C8C0B7]">
                No numeric columns detected yet. Ask ore a question below or open a spreadsheet with numbers.
              </p>
            ) : (
              <div className="h-[190px] flex items-end justify-between gap-3 px-2 pt-4">
                {chartPreview.map((pt, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-1.5 min-w-0">
                    <div
                      className="w-full max-w-[42px] rounded-t-md transition-all duration-300"
                      style={{
                        height: `${pt.pct}%`,
                        backgroundColor:
                          i === chartPreview.length - 1 ? '#C76542' : '#B77A56',
                      }}
                    />
                    <span className="text-[11px] text-[#6B645D] dark:text-[#C8C0B7] truncate max-w-full">{pt.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAnalyzeQuestion();
            }}
            className="flex items-center gap-2"
          >
            <div className="relative flex-1">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                <OreSymbol size={16} />
              </span>
              <input
                type="text"
                value={analystPrompt}
                onChange={(e) => setAnalystPrompt(e.target.value)}
                placeholder="Ask ore anything about your data (e.g. 'Summarize top categories')..."
                className="w-full h-10 pl-9 pr-4 rounded-full border border-[#E5DDD2] dark:border-[#3F3A36] bg-white dark:bg-[#292725] text-[13px] text-[#292725] dark:text-[#FAF8F4] placeholder:text-[#8E867D] focus:outline-none focus:border-[#C76542]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              aria-label="Ask ore"
              className="w-10 h-10 rounded-full bg-[#292725] dark:bg-[#C76542] text-[#FAF8F4] flex items-center justify-center disabled:opacity-50 cursor-pointer shrink-0"
            >
              {loading ? <OreLoader size={16} /> : <Send className="w-4 h-4" />}
            </button>
          </form>
        </div>
      )}

      {/* #7 Formula Generator */}
      {activeTool === 'formula' && (
        <div className="rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] p-6 space-y-5 max-w-[760px]">
          <div className="space-y-1">
            <h2 className="text-[16px] font-semibold text-[#252422] dark:text-white">
              Describe what you want to calculate.
            </h2>
            <p className="text-[12px] text-[#77746F]">
              Target sheet: <span className="font-medium text-[#252422] dark:text-white">{selectedWorkbook.title}</span>
            </p>
          </div>

          <input
            type="text"
            value={formulaPrompt}
            onChange={(e) => setFormulaPrompt(e.target.value)}
            placeholder="e.g. Get the total sales for Kathmandu or calculate profit margin"
            className="w-full h-11 px-4 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-[#FAF9F6] dark:bg-[var(--sc-bg)] text-[13px] text-[#252422] dark:text-white focus:outline-none focus:border-[#302A27] dark:focus:border-[#B77958]"
          />

          <button
            type="button"
            disabled={loading}
            onClick={handleGenerateFormula}
            className="h-10 px-5 rounded-lg bg-[#292725] dark:bg-[#C76542] text-[#FAF8F4] text-[13px] font-semibold inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {loading ? <OreLoader size={16} /> : <OreSymbol size={15} tone="light" />}
            {loading ? 'ore is calculating...' : 'Generate Formula →'}
          </button>

          {generatedFormula && (
            <div className="rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-[#FAF9F6] dark:bg-[var(--sc-bg)] p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <code className="font-mono text-[13px] font-medium text-[#252422] dark:text-white break-all">
                  {generatedFormula.formula}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(generatedFormula.formula);
                    setCopiedFormula(true);
                    window.setTimeout(() => setCopiedFormula(false), 1800);
                  }}
                  className="h-7 px-2.5 rounded-md border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
                >
                  {copiedFormula ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  {copiedFormula ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-[12px] text-[#77746F]">{generatedFormula.explanation}</p>
              <button
                type="button"
                onClick={() => onWorkbookReady(generatedFormula.workbook)}
                className="h-8 px-3.5 rounded-lg bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] text-[12px] font-semibold cursor-pointer"
              >
                Insert into Sheet
              </button>
            </div>
          )}
        </div>
      )}

      {/* #8 Chart Builder */}
      {activeTool === 'charts' && (
        <div className="rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-[#252422] dark:text-white">Select Data</label>
              <select
                value={selectedProjId}
                onChange={(e) => setSelectedProjId(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] text-[12px] text-[#252422] dark:text-white"
              >
                {projects.length === 0 && <option value="">{activeWorkbook.title}</option>}
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-[#252422] dark:text-white">Chart Type</label>
              <select
                value={chartType}
                onChange={(e) => setChartType(e.target.value as 'bar' | 'horizontal')}
                className="w-full h-9 px-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] text-[12px] text-[#252422] dark:text-white"
              >
                <option value="bar">Bar Chart</option>
                <option value="horizontal">Horizontal Bar</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-[12px] font-medium text-[#252422] dark:text-white">Chart Title</label>
              <input
                type="text"
                value={chartTitle}
                onChange={(e) => setChartTitle(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] text-[12px] text-[#252422] dark:text-white"
              />
            </div>

            <button
              type="button"
              onClick={() => onWorkbookReady(selectedWorkbook)}
              className="w-full h-9 rounded-lg bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] text-[12px] font-semibold cursor-pointer"
            >
              Open Source Sheet
            </button>
          </div>

          <div className="lg:col-span-8 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-[#FAF9F6] dark:bg-[var(--sc-bg)] p-5 flex flex-col">
            <h3 className="text-[14px] font-semibold text-center text-[#252422] dark:text-white mb-4">
              {chartTitle || selectedWorkbook.title}
            </h3>
            {chartPreview.length === 0 ? (
              <p className="py-14 text-center text-[12px] text-[#77746F]">
                No numeric rows found in this spreadsheet.
              </p>
            ) : chartType === 'bar' ? (
              <div className="flex-1 min-h-[200px] flex items-end justify-between gap-3 px-4 pt-4">
                {chartPreview.map((pt, i) => (
                  <div key={i} className="flex-1 flex flex-col items-center justify-end h-full gap-1.5 min-w-0">
                    <span className="text-[10px] text-[#77746F] tabular-nums">
                      {pt.value.toLocaleString(undefined, { maximumFractionDigits: 1 })}
                    </span>
                    <div
                      className="w-full max-w-[38px] rounded-t-sm transition-all duration-300"
                      style={{
                        height: `${pt.pct}%`,
                        backgroundColor: i === chartPreview.length - 1 ? '#C65D38' : 'rgba(48, 42, 39, 0.72)',
                      }}
                    />
                    <span className="text-[11px] text-[#77746F] truncate max-w-full">{pt.label}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-3 py-2">
                {chartPreview.map((pt, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <span className="w-24 text-[11px] text-[#77746F] truncate text-right">{pt.label}</span>
                    <div className="flex-1 h-6 rounded bg-[#E8E5DF]/60 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded transition-all duration-300"
                        style={{
                          width: `${pt.pct}%`,
                          backgroundColor: '#C65D38',
                        }}
                      />
                    </div>
                    <span className="w-14 text-[11px] font-medium text-[#252422] dark:text-white tabular-nums">
                      {pt.value.toLocaleString(undefined, { maximumFractionDigits: 1 })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* #9 Data Cleaning */}
      {activeTool === 'clean' && (
        <div className="rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] p-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 space-y-4">
            <ul className="space-y-2.5">
              {CLEANING_STEPS.map((step) => {
                const checked = checkedCleaners.includes(step.id);
                return (
                  <li key={step.id}>
                    <button
                      type="button"
                      onClick={() => toggleCleaner(step.id)}
                      className="flex items-center gap-2.5 text-[13px] font-medium text-[#252422] dark:text-white cursor-pointer"
                    >
                      <span
                        className={`w-4 h-4 rounded-full flex items-center justify-center transition-colors ${
                          checked ? 'bg-emerald-600 text-white' : 'border border-[#D6D1C8]'
                        }`}
                      >
                        {checked && <Check className="w-2.5 h-2.5" strokeWidth={3} />}
                      </span>
                      {step.label}
                    </button>
                  </li>
                );
              })}
            </ul>

            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="h-8 px-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] text-[12px] text-[#66625D] dark:text-[var(--sc-text-muted)] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Paperclip className="w-3.5 h-3.5" />
              Upload CSV / TXT
            </button>

            <button
              type="button"
              disabled={loading || !rawData.trim()}
              onClick={handleCleanData}
              className="w-full h-10 rounded-lg bg-[#292725] dark:bg-[#C76542] hover:bg-[#1E1C1A] dark:hover:bg-[#B85938] text-[#FAF8F4] text-[13px] font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
            >
              {loading ? <OreLoader size={16} /> : <OreSymbol size={15} tone="light" />}
              {loading ? 'ore is cleaning...' : 'Run Cleaning →'}
            </button>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <textarea
              rows={4}
              value={rawData}
              onChange={(e) => setRawData(e.target.value)}
              placeholder="Paste raw messy CSV rows here to preview and clean..."
              className="w-full rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-[#FAF9F6] dark:bg-[var(--sc-bg)] p-3 text-[12px] font-mono text-[#252422] dark:text-white focus:outline-none focus:border-[#302A27] dark:focus:border-[#B77958] resize-none"
            />
            <div className="rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] overflow-hidden">
              <div className="px-3 py-2 bg-[#FAF9F6] dark:bg-[var(--sc-bg-subtle)] border-b border-[#E8E5DF] dark:border-[var(--sc-border)] text-[11px] font-semibold text-[#77746F]">
                Preview Changes
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[12px] border-collapse">
                  <tbody>
                    {previewRows.map((row, rIdx) => (
                      <tr key={rIdx} className="border-b last:border-b-0 border-[#F2EDE6] dark:border-[var(--sc-border)]">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`px-3 py-2 ${
                              rIdx === 0 ? 'font-semibold text-[#252422] dark:text-white' : 'text-[#66625D] dark:text-[var(--sc-text-muted)]'
                            }`}
                          >
                            {cell || '—'}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* #10 Automations (honest on-demand actions + note on background cron) */}
      {activeTool === 'automations' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-[#FAF9F6] dark:bg-[var(--sc-surface)] px-4 py-3 text-[12px] text-[#77746F]">
            Scheduled background execution requires a cron job backend not yet connected. You can launch any workflow below on demand right now.
          </div>

          <div className="grid grid-cols-1 gap-3">
            {[
              {
                title: 'Monthly Report Generator',
                desc: 'Generate a formatted monthly summary workbook with AI.',
                action: () => onToolChange('maker'),
                label: 'Run now',
              },
              {
                title: 'Data Cleaner',
                desc: 'Deduplicate, trim, and standardize imported CSV rows.',
                action: () => onToolChange('clean'),
                label: 'Run now',
              },
              {
                title: 'Formula Assistant',
                desc: 'Add SUM, AVERAGE, and IF formulas to an existing workbook.',
                action: () => onToolChange('formula'),
                label: 'Run now',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] px-5 py-4 flex items-center justify-between gap-4"
              >
                <div>
                  <h3 className="text-[14px] font-semibold text-[#252422] dark:text-white">
                    {item.title}
                  </h3>
                  <p className="text-[12px] text-[#77746F]">{item.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={item.action}
                  className="h-8 px-3.5 rounded-lg bg-[#F2EDE6] dark:bg-white/10 text-[#252422] dark:text-[#F3F0EA] hover:bg-[#EAE5DC] dark:bg-white/15 text-[12px] font-semibold shrink-0 cursor-pointer"
                >
                  {item.label}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
