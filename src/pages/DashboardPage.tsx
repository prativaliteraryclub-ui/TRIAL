import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUp,
  AudioLines,
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  History,
  Mic,
  Paperclip,
  Pencil,
  PenSquare,
  Plus,
  RotateCcw,
  Search,
  Square,
  TableProperties,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  TrendingUp,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import type {
  ActivityLogEntry,
  AppRoute,
  DataDumpItem,
  UserProfile,
  Workbook,
  WorkbookProject,
} from '../types/sheetcraft';
import type { AiToolTab } from '../components/AppShell';
import { OreLoader, OreSymbol } from '../components/ui/OreLogo';
import { OreResponseContent } from '../components/ui/OreResponse';
import { AnimatedBorder } from '../components/ui/animated-border';
import { OreVoiceModal } from '../components/ui/OreVoiceModal';
import { evaluateCellValue, formatDisplayValue } from '../lib/formulaEngine';
import { exportSheetToCsv, exportWorkbookToXlsx } from '../lib/excelExport';

interface DashboardPageProps {
  user: UserProfile;
  projects: WorkbookProject[];
  dataDumps: DataDumpItem[];
  activityLogs: ActivityLogEntry[];
  onCreateBlankSheet: () => void;
  onOpenProject: (project: WorkbookProject) => void;
  onRenameProject: (project: WorkbookProject, newTitle: string) => Promise<void>;
  onDuplicateProject: (project: WorkbookProject) => Promise<void>;
  onDeleteProject: (project: WorkbookProject) => Promise<void>;
  onImportWorkbook: (wb: Workbook, sourceFilename: string) => void;
  onSaveDataDump: (
    title: string,
    rawContent: string,
    sourceType: DataDumpItem['sourceType'],
    instruction?: string
  ) => Promise<void>;
  onOpenAiTool: (tool: AiToolTab) => void;
  onNavigate: (route: AppRoute) => void;
  onLogActivity: (entry: {
    type: ActivityLogEntry['type'];
    title: string;
    detail: string;
    targetName?: string;
  }) => void;
  onToast: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

type PromptMode = 'build' | 'analyze' | 'formula';

interface ChatMessage {
  id: string;
  role: 'user' | 'ore';
  text: string;
  mode?: PromptMode;
  attachmentName?: string;
  workbook?: Workbook;
  error?: boolean;
  feedback?: 'up' | 'down';
  streaming?: boolean;
}

interface OreConversation {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

const SUGGESTIONS: {
  label: string;
  hint: string;
  prompt: string;
  mode: PromptMode;
  icon: 'wallet' | 'sales' | 'attendance' | 'clean';
}[] = [
  {
    label: 'Monthly budget',
    hint: 'Income, expenses & SUM totals',
    prompt:
      'Build a personal monthly budget workbook with income, fixed expenses, variable expenses, and a summary tab using SUM formulas.',
    mode: 'build',
    icon: 'wallet',
  },
  {
    label: 'Sales tracker',
    hint: 'Regional revenue & unit formulas',
    prompt:
      'Create a Q1 sales tracker with region, product, units sold, unit price, revenue formulas, and a totals row.',
    mode: 'build',
    icon: 'sales',
  },
  {
    label: 'Attendance sheet',
    hint: 'Counts & presence percentages',
    prompt:
      'Create a monthly student attendance sheet for 10 students with present count, absent count, and attendance percentage formulas.',
    mode: 'build',
    icon: 'attendance',
  },
  {
    label: 'Organize messy notes',
    hint: 'Attach rough notes or a file',
    prompt: 'Clean and organize my messy data into a neat table with totals.',
    mode: 'analyze',
    icon: 'clean',
  },
];

function renderSuggestionIcon(kind: 'wallet' | 'sales' | 'attendance' | 'clean') {
  const cls = 'w-4 h-4 text-[#C65D38] dark:text-[#D4724F]';
  switch (kind) {
    case 'wallet':
      return <Wallet className={cls} strokeWidth={1.75} />;
    case 'sales':
      return <TrendingUp className={cls} strokeWidth={1.75} />;
    case 'attendance':
      return <Users className={cls} strokeWidth={1.75} />;
    case 'clean':
      return <TableProperties className={cls} strokeWidth={1.75} />;
  }
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function loadConversations(uid: string): OreConversation[] {
  try {
    const raw = window.localStorage.getItem(`sheetcraft_ore_chats_${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as OreConversation[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistConversations(uid: string, list: OreConversation[]) {
  try {
    window.localStorage.setItem(`sheetcraft_ore_chats_${uid}`, JSON.stringify(list.slice(0, 40)));
  } catch {
    // ignore storage quota errors
  }
}

function WorkbookInlinePreview({
  workbook,
  currency,
  onOpenInEditor,
  onExportXlsx,
  onExportCsv,
}: {
  workbook: Workbook;
  currency: string;
  onOpenInEditor: () => void;
  onExportXlsx: () => void;
  onExportCsv: (sheetIdx: number) => void;
}) {
  const [tabIdx, setTabIdx] = useState(0);
  const [expanded, setExpanded] = useState(false);

  const safeIdx = Math.min(tabIdx, Math.max(0, workbook.sheets.length - 1));
  const sheet = workbook.sheets[safeIdx];
  if (!sheet) return null;

  const visibleRows = expanded ? sheet.rows : sheet.rows.slice(0, 7);
  const hiddenCount = Math.max(0, sheet.rows.length - visibleRows.length);

  return (
    <div className="mt-3.5 rounded-2xl border border-[#E8E5DF] dark:border-[#33302B] bg-white dark:bg-[#22201D] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#E8E5DF] dark:border-[#33302B]">
        <div className="flex items-center gap-2 min-w-0">
          <FileSpreadsheet className="w-4 h-4 text-[#C65D38] shrink-0" strokeWidth={1.75} />
          <span className="text-[13px] font-medium text-[#252422] dark:text-[#F3F0EA] truncate">
            {workbook.filename || workbook.title}
          </span>
          <span className="text-[11px] text-[#77746F] dark:text-[#A9A096] tabular-nums shrink-0">
            {workbook.sheets.length} {workbook.sheets.length === 1 ? 'sheet' : 'sheets'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {workbook.sheets.length > 1 &&
            workbook.sheets.map((s, idx) => (
              <button
                key={`${s.name}-${idx}`}
                type="button"
                onClick={() => {
                  setTabIdx(idx);
                  setExpanded(false);
                }}
                className={`px-2.5 py-1 rounded-md text-[12px] transition-colors cursor-pointer ${
                  safeIdx === idx
                    ? 'bg-[#F2EDE6] dark:bg-[#35302B] text-[#252422] dark:text-[#F3F0EA] font-medium'
                    : 'text-[#77746F] dark:text-[#A9A096] hover:text-[#252422] dark:hover:text-[#F3F0EA]'
                }`}
              >
                {s.name}
              </button>
            ))}
        </div>
      </div>

      <div className="overflow-x-auto sc-scroll">
        <table className="w-full border-collapse text-[12.5px]">
          <thead>
            <tr className="bg-[#FAF9F6] dark:bg-[#1E1C1A] border-b border-[#E8E5DF] dark:border-[#33302B]">
              {sheet.columns.map((col, cIdx) => (
                <th
                  key={`${col.key}-${cIdx}`}
                  className={`px-3.5 py-2 font-medium text-[#66625D] dark:text-[#B6ADA3] whitespace-nowrap ${
                    col.format === 'currency' || col.format === 'number' || col.format === 'percent'
                      ? 'text-right'
                      : 'text-left'
                  }`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, rIdx) => (
              <tr
                key={rIdx}
                className="border-b last:border-b-0 border-[#F2EDE6] dark:border-[#2C2824]"
              >
                {sheet.columns.map((col, cIdx) => {
                  const evaluated = evaluateCellValue(workbook.sheets, safeIdx, rIdx, cIdx);
                  const display = formatDisplayValue(evaluated, col.format, currency);
                  const isNumeric =
                    col.format === 'currency' || col.format === 'number' || col.format === 'percent';
                  const isFormula = (row[cIdx] ?? '').startsWith('=');
                  return (
                    <td
                      key={`${rIdx}-${cIdx}`}
                      title={isFormula ? row[cIdx] : undefined}
                      className={`px-3.5 py-2 whitespace-nowrap tabular-nums text-[#252422] dark:text-[#EFEAE2] ${
                        isNumeric ? 'text-right' : 'text-left'
                      } ${isFormula ? 'font-medium' : ''}`}
                    >
                      {display}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2 border-t border-[#E8E5DF] dark:border-[#33302B] bg-[#FAF9F6] dark:bg-[#1E1C1A] text-[12px]">
        <div className="flex items-center gap-3 text-[#77746F] dark:text-[#A9A096]">
          <span className="tabular-nums">{sheet.rows.length} rows</span>
          {hiddenCount > 0 ? (
            <button
              type="button"
              onClick={() => setExpanded(true)}
              className="text-[#C65D38] hover:underline cursor-pointer"
            >
              Show {hiddenCount} more
            </button>
          ) : (
            sheet.rows.length > 7 && (
              <button
                type="button"
                onClick={() => setExpanded(false)}
                className="hover:text-[#252422] dark:hover:text-[#F3F0EA] cursor-pointer"
              >
                Show less
              </button>
            )
          )}
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => onExportCsv(safeIdx)}
            className="text-[#77746F] dark:text-[#A9A096] hover:text-[#252422] dark:hover:text-[#F3F0EA] cursor-pointer"
          >
            CSV
          </button>
          <button
            type="button"
            onClick={onExportXlsx}
            className="inline-flex items-center gap-1.5 text-[#77746F] dark:text-[#A9A096] hover:text-[#252422] dark:hover:text-[#F3F0EA] cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Download .xlsx</span>
          </button>
          <button
            type="button"
            onClick={onOpenInEditor}
            className="inline-flex items-center gap-1.5 font-medium text-[#252422] dark:text-[#F3F0EA] hover:text-[#C65D38] dark:hover:text-[#D4724F] cursor-pointer"
          >
            <PenSquare className="w-3.5 h-3.5" strokeWidth={1.75} />
            <span>Open in Editor</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function DashboardPage({
  user,
  projects,
  onOpenProject,
  onImportWorkbook,
  onSaveDataDump,
  onNavigate,
  onLogActivity,
  onToast,
}: DashboardPageProps) {
  const [conversations, setConversations] = useState<OreConversation[]>(() =>
    loadConversations(user.uid)
  );
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [renamingConvId, setRenamingConvId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const [prompt, setPrompt] = useState('');
  const [mode, setMode] = useState<PromptMode>('build');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [streamingMsgId, setStreamingMsgId] = useState<string | null>(null);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [attachedName, setAttachedName] = useState<string | null>(null);
  const [composerFocused, setComposerFocused] = useState(false);
  const [typedHint, setTypedHint] = useState('');
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [dictating, setDictating] = useState(false);
  const dictateRef = useRef<{ stop: () => void; abort: () => void } | null>(null);
  const dictatePrefixRef = useRef('');
  const welcomeRef = useRef<HTMLDivElement>(null);
  const [cursorSpot, setCursorSpot] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 42,
    active: false,
  });

  // Animated typewriter placeholder with blinking cursor when prompt is empty & idle
  useEffect(() => {
    const samples = [
      'Build a monthly budget with totals',
      'Turn my messy sales notes into a table',
      'Write a formula between two tabs',
      'Track attendance for 24 students',
    ];
    const prefersReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setTypedHint(samples[0]);
      return;
    }
    let phraseIdx = 0;
    let charIdx = 0;
    let deleting = false;
    let timerId = 0;

    const tick = () => {
      const target = samples[phraseIdx];
      if (!deleting) {
        charIdx += 1;
        setTypedHint(target.slice(0, charIdx));
        if (charIdx >= target.length) {
          deleting = true;
          timerId = window.setTimeout(tick, 1700);
          return;
        }
        timerId = window.setTimeout(tick, 38);
      } else {
        charIdx -= 1;
        setTypedHint(target.slice(0, Math.max(0, charIdx)));
        if (charIdx <= 0) {
          deleting = false;
          phraseIdx = (phraseIdx + 1) % samples.length;
          timerId = window.setTimeout(tick, 280);
          return;
        }
        timerId = window.setTimeout(tick, 20);
      }
    };
    timerId = window.setTimeout(tick, 360);
    return () => window.clearTimeout(timerId);
  }, []);
  const [attachedContent, setAttachedContent] = useState<string | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingDraft, setEditingDraft] = useState('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  const currency = user.defaultCurrency || 'USD';
  const firstName = (user.displayName || user.username || 'there').trim().split(/\s+/)[0];
  const greeting = useMemo(() => getGreeting(), []);

  useEffect(() => {
    setConversations(loadConversations(user.uid));
  }, [user.uid]);

  const syncConversation = (convId: string, nextMessages: ChatMessage[], firstTitle?: string) => {
    setConversations((prev) => {
      const existing = prev.find((c) => c.id === convId);
      const updated: OreConversation = existing
        ? { ...existing, messages: nextMessages, updatedAt: new Date().toISOString() }
        : {
            id: convId,
            title: (firstTitle || 'New conversation').slice(0, 56),
            updatedAt: new Date().toISOString(),
            messages: nextMessages,
          };
      const next = [updated, ...prev.filter((c) => c.id !== convId)];
      persistConversations(user.uid, next);
      return next;
    });
  };

  const latestWorkbook = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].workbook) return messages[i].workbook;
    }
    return null;
  }, [messages]);

  const recentProjects = useMemo(
    () =>
      [...projects]
        .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
        .slice(0, 3),
    [projects]
  );

  const filteredConversations = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  }, [conversations, historySearch]);

  useEffect(() => {
    if (messages.length > 0 || loading) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [messages, loading]);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [prompt]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 120_000) {
      onToast('error', 'File too large', 'Please attach a CSV, TSV, TXT, or JSON file under 120 KB.');
      e.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setAttachedName(file.name);
      setAttachedContent(content);
      setMode('analyze');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const clearAttachment = () => {
    setAttachedName(null);
    setAttachedContent(null);
  };

  const stopGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
  };

  const handleCopyResponse = (msgId: string, text: string) => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopiedMsgId(msgId);
      window.setTimeout(() => {
        setCopiedMsgId((curr) => (curr === msgId ? null : curr));
      }, 1600);
    });
  };

  const handleFeedback = (msgId: string, value: 'up' | 'down') => {
    setMessages((prev) => {
      const next = prev.map((m) =>
        m.id === msgId ? { ...m, feedback: m.feedback === value ? undefined : value } : m
      );
      if (activeConvId) {
        syncConversation(activeConvId, next);
      }
      return next;
    });
  };

  const runOreRequest = async (opts: {
    baseMessages: ChatMessage[];
    convId: string;
    userText: string;
    activeMode: PromptMode;
    fileName: string | null;
    fileData: string | null;
    contextWorkbook: Workbook | null;
  }) => {
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setStatusText('Understanding your request...');

    const oreId = `o-${Date.now()}`;
    let streamedText = '';
    let hasInsertedOreMsg = false;
    let finalWorkbook: Workbook | null = null;
    let finalExplanation = '';

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const upsertStreamingMsg = (text: string, streaming: boolean, workbook?: Workbook) => {
      const msg: ChatMessage = {
        id: oreId,
        role: 'ore',
        text,
        streaming,
        ...(workbook ? { workbook } : {}),
      };
      hasInsertedOreMsg = true;
      setMessages([...opts.baseMessages, msg]);
      return [...opts.baseMessages, msg];
    };

    try {
      const shouldPassWorkbook =
        opts.contextWorkbook &&
        !(opts.activeMode === 'analyze' && opts.fileData) &&
        (opts.activeMode === 'formula' || opts.baseMessages.length > 1);

      const finalPrompt =
        opts.activeMode === 'formula'
          ? shouldPassWorkbook
            ? `Add or update live Excel formulas to answer this request: ${opts.userText}`
            : `Build a focused spreadsheet with live Excel formulas for: ${opts.userText}`
          : opts.userText;

      const sanitizedWorkbook = shouldPassWorkbook && opts.contextWorkbook
        ? {
            title: opts.contextWorkbook.title || 'Workbook',
            filename: opts.contextWorkbook.filename || 'workbook.xlsx',
            category: opts.contextWorkbook.category,
            summary: opts.contextWorkbook.summary,
            sheets: (opts.contextWorkbook.sheets || []).map((s) => ({
              name: s.name || 'Sheet 1',
              columns: (s.columns || []).map((c, idx) => ({
                key: c.key || `col_${idx}`,
                header: c.header || '',
                width: Number(c.width) || 14,
                format: c.format || 'text',
              })),
              rows: (s.rows || []).map((r) => (r || []).map((cell) => (cell == null ? '' : String(cell)))),
            })),
          }
        : undefined;

      const res = await fetch('/api/spreadsheets/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          mode: opts.activeMode,
          prompt: finalPrompt,
          attachedData: opts.fileData || undefined,
          attachedFilename: opts.fileName || undefined,
          workbook: sanitizedWorkbook,
          maxSheets: 4,
          currency,
        }),
      });

      if (!res.ok) {
        let errMessage = `Could not complete request (HTTP ${res.status}).`;
        try {
          const errData = (await res.json()) as { error?: string };
          if (errData.error) errMessage = errData.error;
        } catch {
          if (res.status === 502 || res.status === 504) {
            errMessage = 'ore took too long to respond. Try a slightly smaller prompt.';
          }
        }
        throw new Error(errMessage);
      }

      if (!res.body) {
        throw new Error('Streaming response unavailable.');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      const processLine = async (rawLine: string) => {
        const line = rawLine.trim();
        if (!line) return;

        let evt: {
          type?: string;
          text?: string;
          workbook?: Workbook;
          explanation?: string;
          error?: string;
        };
        try {
          evt = JSON.parse(line);
        } catch {
          return;
        }

        if (evt.type === 'status' && evt.text) {
          setStatusText(evt.text);
        } else if (evt.type === 'chunk' && typeof evt.text === 'string') {
          streamedText += evt.text;
          setStreamingMsgId(oreId);
          upsertStreamingMsg(streamedText, true);
          if (!prefersReducedMotion) {
            await new Promise((resolve) => window.setTimeout(resolve, 18));
          }
        } else if (evt.type === 'result' && evt.workbook) {
          return { workbook: evt.workbook, explanation: evt.explanation || streamedText };
        } else if (evt.type === 'error') {
          throw new Error(evt.error || 'Could not process request.');
        }
        return undefined;
      };

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const rawLine of lines) {
          const result = await processLine(rawLine);
          if (result) {
            finalWorkbook = result.workbook;
            finalExplanation = result.explanation;
          }
        }
      }

      if (buffer.trim()) {
        const result = await processLine(buffer);
        if (result) {
          finalWorkbook = result.workbook;
          finalExplanation = result.explanation;
        }
      }

      if (!finalWorkbook) {
        throw new Error('No workbook returned from ore.');
      }

      const sheetCount = finalWorkbook.sheets.length;
      const summaryText =
        finalExplanation.trim() ||
        finalWorkbook.summary ||
        `Created ${finalWorkbook.title} with ${sheetCount} ${sheetCount === 1 ? 'tab' : 'tabs'} and live formulas.`;

      const nextMessages = upsertStreamingMsg(summaryText, false, finalWorkbook);
      syncConversation(opts.convId, nextMessages, opts.userText);

      if (opts.activeMode === 'analyze' && opts.fileData) {
        const ext = (opts.fileName || '').split('.').pop()?.toLowerCase();
        const inferredSource: DataDumpItem['sourceType'] =
          ext === 'csv' ? 'csv' : ext === 'tsv' ? 'tsv' : ext === 'json' ? 'json' : 'text';

        void onSaveDataDump(
          opts.fileName || finalWorkbook.title,
          opts.fileData.slice(0, 50000),
          inferredSource,
          opts.userText
        ).catch(() => {});
      }

      onLogActivity({
        type: 'ai_generated',
        title: shouldPassWorkbook ? 'ore updated spreadsheet' : 'ore generated spreadsheet',
        detail: opts.userText.slice(0, 80),
        targetName: finalWorkbook.filename || finalWorkbook.title,
      });
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        if (hasInsertedOreMsg && streamedText.trim()) {
          const stoppedMessages = upsertStreamingMsg(streamedText, false);
          syncConversation(opts.convId, stoppedMessages, opts.userText);
        }
        onToast('info', 'Generation stopped');
        return;
      }
      const msg = err instanceof Error ? err.message : 'Something went wrong.';
      const nextMessages: ChatMessage[] = hasInsertedOreMsg && streamedText.trim()
        ? [
            ...opts.baseMessages,
            {
              id: oreId,
              role: 'ore',
              text: streamedText,
              streaming: false,
            },
            {
              id: `e-${Date.now()}`,
              role: 'ore',
              text: msg,
              error: true,
            },
          ]
        : [
            ...opts.baseMessages,
            {
              id: `e-${Date.now()}`,
              role: 'ore',
              text: msg,
              error: true,
            },
          ];
      setMessages(nextMessages);
      syncConversation(opts.convId, nextMessages, opts.userText);
      onToast('error', 'ore ran into an issue', msg);
    } finally {
      abortRef.current = null;
      setLoading(false);
      setStreamingMsgId(null);
      setStatusText('');
    }
  };

  const submitPrompt = async (overridePrompt?: string, overrideMode?: PromptMode) => {
    const rawText = (overridePrompt ?? prompt).trim();
    const activeMode = overrideMode ?? mode;

    if (!rawText && !attachedContent) return;
    if (loading) return;

    const userText = rawText || `Analyze and clean ${attachedName || 'attached data'}.`;
    const fileName = attachedName;
    const fileData = attachedContent;
    const convId = activeConvId || `conv-${Date.now()}`;
    if (!activeConvId) setActiveConvId(convId);

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: userText,
      mode: activeMode,
      attachmentName: fileName ?? undefined,
    };

    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    syncConversation(convId, nextMessages, userText);
    setPrompt('');
    clearAttachment();

    await runOreRequest({
      baseMessages: nextMessages,
      convId,
      userText,
      activeMode,
      fileName,
      fileData,
      contextWorkbook: latestWorkbook ?? null,
    });
  };

  const handleRegenerate = async (oreMsgIdx: number) => {
    if (loading) return;
    const userMsgIdx = oreMsgIdx - 1;
    const userMsg = messages[userMsgIdx];
    if (!userMsg || userMsg.role !== 'user') return;

    const truncated = messages.slice(0, oreMsgIdx);
    const convId = activeConvId || `conv-${Date.now()}`;
    let priorWorkbook: Workbook | null = null;
    for (let i = userMsgIdx - 1; i >= 0; i--) {
      if (messages[i].workbook) {
        priorWorkbook = messages[i].workbook || null;
        break;
      }
    }

    setMessages(truncated);
    await runOreRequest({
      baseMessages: truncated,
      convId,
      userText: userMsg.text,
      activeMode: userMsg.mode || 'build',
      fileName: userMsg.attachmentName || null,
      fileData: null,
      contextWorkbook: priorWorkbook,
    });
  };

  const handleSaveEditedPrompt = async (userMsgIdx: number) => {
    const newText = editingDraft.trim();
    if (!newText || loading) return;
    const oldMsg = messages[userMsgIdx];
    if (!oldMsg || oldMsg.role !== 'user') return;

    const convId = activeConvId || `conv-${Date.now()}`;
    const updatedUserMsg: ChatMessage = { ...oldMsg, text: newText };
    const truncated = [...messages.slice(0, userMsgIdx), updatedUserMsg];
    let priorWorkbook: Workbook | null = null;
    for (let i = userMsgIdx - 1; i >= 0; i--) {
      if (messages[i].workbook) {
        priorWorkbook = messages[i].workbook || null;
        break;
      }
    }

    setEditingMsgId(null);
    setEditingDraft('');
    setMessages(truncated);
    syncConversation(convId, truncated, newText);

    await runOreRequest({
      baseMessages: truncated,
      convId,
      userText: newText,
      activeMode: oldMsg.mode || 'build',
      fileName: null,
      fileData: null,
      contextWorkbook: priorWorkbook,
    });
  };

  const handleExportXlsx = async (wb: Workbook) => {
    try {
      await exportWorkbookToXlsx(wb, currency);
      onLogActivity({
        type: 'exported',
        title: 'Exported .xlsx workbook',
        detail: `${wb.sheets.length} sheet(s)`,
        targetName: wb.filename || wb.title,
      });
      onToast('success', 'Downloaded .xlsx', wb.filename || wb.title);
    } catch {
      onToast('error', 'Export failed', 'Could not export Excel file.');
    }
  };

  const handleExportCsv = (wb: Workbook, sheetIdx: number) => {
    const sheet = wb.sheets[sheetIdx];
    if (!sheet) return;
    exportSheetToCsv(wb.sheets, sheetIdx, wb.filename || wb.title, currency);
    onToast('success', 'Downloaded .csv', sheet.name);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void submitPrompt();
    }
  };

  const startNewChat = () => {
    stopGeneration();
    setActiveConvId(null);
    setMessages([]);
    setPrompt('');
    clearAttachment();
    setMode('build');
    setEditingMsgId(null);
    window.setTimeout(() => textareaRef.current?.focus(), 40);
  };

  const openConversation = (conv: OreConversation) => {
    stopGeneration();
    setActiveConvId(conv.id);
    setMessages(conv.messages);
    setHistoryOpen(false);
    setEditingMsgId(null);
  };

  const deleteConversation = (convId: string) => {
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== convId);
      persistConversations(user.uid, next);
      return next;
    });
    if (activeConvId === convId) {
      startNewChat();
    }
  };

  const commitRenameConversation = (convId: string) => {
    const clean = renameDraft.trim();
    if (!clean) {
      setRenamingConvId(null);
      return;
    }
    setConversations((prev) => {
      const next = prev.map((c) => (c.id === convId ? { ...c, title: clean } : c));
      persistConversations(user.uid, next);
      return next;
    });
    setRenamingConvId(null);
  };

  const hasConversation = messages.length > 0;
  const canSend = (prompt.trim().length > 0 || Boolean(attachedContent)) && !loading;

  const handleVoiceTurnComplete = (userText: string, oreText: string, workbook?: Workbook) => {
    const convId = activeConvId || `conv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    if (!activeConvId) setActiveConvId(convId);

    const userMsg: ChatMessage = {
      id: `u-voice-${Date.now()}`,
      role: 'user',
      text: userText,
      mode,
    };
    const oreMsg: ChatMessage = {
      id: `o-voice-${Date.now() + 1}`,
      role: 'ore',
      text: oreText,
      workbook,
    };
    const nextMessages = [...messages, userMsg, oreMsg];
    setMessages(nextMessages);
    syncConversation(convId, nextMessages, userText);
  };

  const stopInlineDictation = () => {
    try {
      dictateRef.current?.stop();
    } catch {
      // ignore
    }
    dictateRef.current = null;
    setDictating(false);
  };

  const toggleInlineDictation = () => {
    if (dictating) {
      stopInlineDictation();
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: ((ev: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
        onerror: ((ev: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
        abort: () => void;
      };
      webkitSpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: ((ev: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
        onerror: ((ev: { error?: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
        abort: () => void;
      };
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setVoiceOpen(true);
      onToast('info', 'Voice dictation unavailable', 'Try Chrome or Edge for direct voice typing.');
      return;
    }

    const rec = new Ctor();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = navigator.language || 'en-US';
    dictatePrefixRef.current = prompt.trim() ? `${prompt.trim()} ` : '';
    let finalChunk = '';

    rec.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const piece = res[0]?.transcript || '';
        if (res.isFinal) {
          finalChunk += `${piece} `;
        } else {
          interim += piece;
        }
      }
      setPrompt(`${dictatePrefixRef.current}${finalChunk}${interim}`.trimStart());
    };

    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed') {
        onToast('error', 'Microphone blocked', 'Allow mic access in your browser to dictate.');
      }
      setDictating(false);
    };

    rec.onend = () => {
      setDictating(false);
      dictateRef.current = null;
    };

    dictateRef.current = rec;
    try {
      rec.start();
      setDictating(true);
      setComposerFocused(true);
    } catch {
      setDictating(false);
    }
  };

  useEffect(() => {
    return () => {
      try {
        dictateRef.current?.abort();
      } catch {
        // ignore
      }
    };
  }, []);

  const composer = (
    <div className="w-full">
      <OreVoiceModal
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        currency={currency}
        onTurnComplete={handleVoiceTurnComplete}
        onToast={onToast}
      />
      <AnimatedBorder
        glow
        duration={5.2}
        width={2}
        color="#C65D38"
        className="w-full rounded-[24px] shadow-[0_14px_40px_-20px_rgba(198,93,56,0.34)]"
        contentClassName="bg-white dark:bg-[#22201D] px-4 sm:px-5 pt-4 pb-3"
      >
      {attachedName && (
        <div className="mb-2 flex items-center">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[12px] bg-[#F3F0EA] dark:bg-[#2E2A26] text-[#252422] dark:text-[#F3F0EA]">
            <Paperclip className="w-3 h-3 text-current opacity-80" />
            <span className="max-w-[220px] truncate">{attachedName}</span>
            <button
              type="button"
              onClick={clearAttachment}
              aria-label="Remove attachment"
              className="ml-0.5 opacity-75 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        </div>
      )}

      <div className="relative">
        {!prompt && !composerFocused && !hasConversation && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 text-[15px] leading-[1.55] flex items-center overflow-hidden whitespace-nowrap text-[#8E8981] dark:text-[#8E867D]"
          >
            <span className="truncate">{typedHint || 'What spreadsheet should ore build?'}</span>
            <motion.span
              animate={{ opacity: [1, 1, 0, 0] }}
              transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
              className="inline-block w-[2px] h-[1.15em] ml-0.5 shrink-0 rounded-full bg-[#C65D38]"
            />
          </div>
        )}
        <textarea
          id="ore-prompt-input"
          name="orePrompt"
          ref={textareaRef}
          rows={hasConversation ? 1 : 2}
          value={prompt}
          onFocus={() => setComposerFocused(true)}
          onBlur={() => setComposerFocused(false)}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            dictating
              ? 'Listening... just speak'
              : hasConversation
              ? 'Ask ore to change a formula, add a column, or build a new tab...'
              : composerFocused
              ? 'Describe your spreadsheet or formula...'
              : ''
          }
          className="relative z-10 w-full resize-none bg-transparent text-[15px] leading-[1.55] focus:outline-none min-h-[28px] max-h-[180px] text-[#252422] dark:text-[#F3F0EA] placeholder:text-[#8E8981] dark:placeholder:text-[#7F776E] caret-[#C65D38]"
        />
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 min-w-0">
          <input
            id="ore-file-upload"
            name="oreFileUpload"
            ref={fileInputRef}
            type="file"
            accept=".csv,.tsv,.txt,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Attach a file"
            aria-label="Attach data file"
            className="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 text-[#77746F] dark:text-[#A9A096] hover:bg-[#F2EDE6] dark:hover:bg-[#33302B] hover:text-[#252422] dark:hover:text-[#F3F0EA]"
          >
            <Paperclip className="w-4 h-4" strokeWidth={1.75} />
          </button>

          <div className="flex items-center gap-0.5 ml-0.5">
            {(['build', 'analyze', 'formula'] as PromptMode[]).map((item) => {
              const active = mode === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setMode(item)}
                  className={`px-2 sm:px-2.5 py-1 rounded-full text-[12px] capitalize transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F2EDE6] dark:bg-[#34302B] text-[#252422] dark:text-[#F3F0EA] font-medium'
                      : 'text-[#77746F] dark:text-[#9A9187] hover:text-[#252422] dark:hover:text-[#F3F0EA]'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={toggleInlineDictation}
            title={dictating ? 'Stop voice dictation' : 'Tap to speak to text'}
            aria-label={dictating ? 'Stop voice dictation' : 'Tap to speak to text'}
            aria-pressed={dictating}
            className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              dictating
                ? 'bg-[#C65D38] text-white'
                : 'text-[#77746F] dark:text-[#A9A096] hover:bg-[#F2EDE6] dark:hover:bg-[#33302B] hover:text-[#C65D38] dark:hover:text-[#E08A68]'
            }`}
          >
            {dictating && (
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-[#C65D38]/40 animate-ping"
              />
            )}
            <Mic className="relative z-10 w-4 h-4" strokeWidth={1.85} />
          </button>

          <button
            type="button"
            onClick={() => {
              stopInlineDictation();
              setVoiceOpen(true);
            }}
            title="Voice mode with ore"
            aria-label="Open voice mode with ore"
            className="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 text-[#77746F] dark:text-[#A9A096] hover:bg-[#F2EDE6] dark:hover:bg-[#33302B] hover:text-[#C65D38] dark:hover:text-[#E08A68]"
          >
            <AudioLines className="w-4 h-4" strokeWidth={1.85} />
          </button>

          {loading ? (
            <button
              type="button"
              onClick={stopGeneration}
              aria-label="Stop generation"
              title="Stop generation"
              className="w-8 h-8 rounded-full bg-[#302A27] dark:bg-[#F3F0EA] text-[#FAF9F6] dark:text-[#171614] flex items-center justify-center hover:opacity-90 transition-opacity cursor-pointer shrink-0"
            >
              <Square className="w-3 h-3 fill-current" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void submitPrompt()}
              disabled={!canSend}
              aria-label="Send prompt to ore"
              className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors shrink-0 ${
                canSend
                  ? 'bg-[#C65D38] hover:bg-[#B2512F] text-white cursor-pointer'
                  : 'bg-[#ECE6DD] dark:bg-[#33302B] text-[#A89F94] dark:text-[#6C655D] cursor-not-allowed'
              }`}
            >
              <ArrowUp className="w-4 h-4" strokeWidth={2.1} />
            </button>
          )}
        </div>
      </div>
      </AnimatedBorder>
    </div>
  );

  const historyDrawer = historyOpen && (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#252422]/25"
      onClick={() => setHistoryOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[320px] h-full bg-[#FAF9F6] dark:bg-[#1E1C1A] border-l border-[#E8E5DF] dark:border-[#33302B] flex flex-col"
      >
        <div className="h-14 px-4 flex items-center justify-between border-b border-[#E8E5DF] dark:border-[#33302B]">
          <span className="text-[13.5px] font-medium text-[#252422] dark:text-[#F3F0EA]">
            Conversations
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                startNewChat();
                setHistoryOpen(false);
              }}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#77746F] hover:text-[#252422] hover:bg-[#EFEBE3] dark:hover:bg-white/10 cursor-pointer"
              title="New conversation"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-[#77746F] hover:text-[#252422] hover:bg-[#EFEBE3] dark:hover:bg-white/10 cursor-pointer"
              aria-label="Close conversations"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-3 border-b border-[#E8E5DF] dark:border-[#33302B]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#77746F] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              id="dashboard-history-search"
              name="historySearch"
              type="text"
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
              placeholder="Search chats..."
              className="w-full h-8 pl-8 pr-3 rounded-lg border border-[#E8E5DF] dark:border-[#33302B] bg-white dark:bg-[#22201D] text-[12.5px] text-[#252422] dark:text-[#F3F0EA] focus:outline-none focus:border-[#302A27]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-0.5 sc-scroll">
          {filteredConversations.length === 0 ? (
            <p className="py-10 text-center text-[12.5px] text-[#77746F]">
              {historySearch ? 'No matching conversations.' : 'No saved conversations yet.'}
            </p>
          ) : (
            filteredConversations.map((conv) => {
              const active = conv.id === activeConvId;
              const isRenaming = renamingConvId === conv.id;
              return (
                <div
                  key={conv.id}
                  className={`group flex items-center gap-1 rounded-lg px-2.5 py-2 transition-colors ${
                    active
                      ? 'bg-[#EAE5DC] dark:bg-white/10'
                      : 'hover:bg-[#EFEBE3] dark:hover:bg-white/[0.06]'
                  }`}
                >
                  {isRenaming ? (
                    <div className="flex items-center gap-1 flex-1 min-w-0">
                      <input
                        id={`rename-conversation-${conv.id}`}
                        name="renameConversation"
                        autoFocus
                        value={renameDraft}
                        onChange={(e) => setRenameDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRenameConversation(conv.id);
                          if (e.key === 'Escape') setRenamingConvId(null);
                        }}
                        className="flex-1 min-w-0 h-6 px-1.5 rounded bg-white dark:bg-[#22201D] border border-[#E8E5DF] text-[12.5px] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => commitRenameConversation(conv.id)}
                        className="p-1 text-[#252422] dark:text-[#F3F0EA] cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => openConversation(conv)}
                        className="flex-1 min-w-0 text-left cursor-pointer"
                      >
                        <p className="text-[12.5px] font-medium text-[#252422] dark:text-[#F3F0EA] truncate">
                          {conv.title}
                        </p>
                        <p className="text-[11px] text-[#77746F] tabular-nums">
                          {conv.messages.length} messages
                        </p>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingConvId(conv.id);
                          setRenameDraft(conv.title);
                        }}
                        aria-label="Rename conversation"
                        className="opacity-0 group-hover:opacity-100 p-1 text-[#77746F] hover:text-[#252422] dark:hover:text-[#F3F0EA] cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteConversation(conv.id)}
                        aria-label="Delete conversation"
                        className="opacity-0 group-hover:opacity-100 p-1 text-[#77746F] hover:text-[#A33B2E] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );

  if (!hasConversation) {
    const activeCount = projects.length;
    const greetingWords = `${greeting}, ${firstName}`.split(' ');

    return (
      <div
        ref={welcomeRef}
        onPointerMove={(e) => {
          if (e.pointerType !== 'mouse' || !welcomeRef.current) return;
          const rect = welcomeRef.current.getBoundingClientRect();
          setCursorSpot({
            x: ((e.clientX - rect.left) / rect.width) * 100,
            y: ((e.clientY - rect.top) / rect.height) * 100,
            active: true,
          });
        }}
        onPointerLeave={() => setCursorSpot((prev) => ({ ...prev, active: false }))}
        className="relative min-h-[calc(100dvh-3.5rem)] w-full bg-[#FAF9F6] dark:bg-[#171614] text-[#252422] dark:text-[#F3F0EA] flex flex-col px-4 sm:px-6 pb-12 overflow-hidden"
      >
        {/* Subtle cursor-following warm ambient light (GPU radial sheen, no spider cursor) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-500 motion-reduce:hidden"
          style={{
            opacity: cursorSpot.active ? 1 : 0,
            background: `radial-gradient(460px circle at ${cursorSpot.x}% ${cursorSpot.y}%, rgba(198, 93, 56, 0.085), transparent 65%)`,
          }}
        />

        {/* Minimal open top row */}
        <div className="relative z-10 w-full max-w-[740px] mx-auto pt-4 pb-2 flex items-center justify-between min-h-[44px]">
          <span className="text-[12.5px] font-medium text-[#77746F] dark:text-[#9A9187]">
            {activeCount > 0
              ? `${activeCount} saved ${activeCount === 1 ? 'workbook' : 'workbooks'}`
              : 'ore assistant'}
          </span>
          {conversations.length > 0 && (
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-[12.5px] font-medium text-[#5B544C] dark:text-[#BEB5AB] hover:text-[#252422] dark:hover:text-[#F3F0EA] hover:bg-[#EFEBE3]/70 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <History className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>History</span>
            </button>
          )}
        </div>

        <div className="relative z-10 w-full max-w-[680px] mx-auto flex-1 flex flex-col items-center justify-center py-6 sm:py-10">
          {/* Open, unboxed greeting lockup with moving word reveal */}
          <div className="flex flex-col items-center text-center mb-7 sm:mb-8">
            <motion.div
              initial={{ opacity: 0, scale: 0.85, rotate: -6 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              whileHover={{ scale: 1.08, rotate: 4 }}
              transition={{ type: 'spring', stiffness: 320, damping: 22 }}
              className="mb-3 cursor-default"
            >
              <OreSymbol size={34} />
            </motion.div>

            <h1 className="text-[28px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.16] text-[#252422] dark:text-[#F3F0EA] flex flex-wrap items-baseline justify-center gap-x-[0.26em]">
              {greetingWords.map((word, idx) => (
                <span key={`${word}-${idx}`} className="overflow-hidden inline-flex pb-0.5">
                  <motion.span
                    initial={{ y: '105%', opacity: 0 }}
                    animate={{ y: '0%', opacity: 1 }}
                    whileHover={{ y: -2, color: '#C65D38' }}
                    transition={{
                      duration: 0.48,
                      delay: 0.06 + idx * 0.07,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="inline-block transition-colors"
                  >
                    {word}
                  </motion.span>
                </span>
              ))}
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="mt-2 max-w-[440px] text-[14px] sm:text-[15px] font-normal leading-[1.55] text-[#66625D] dark:text-[#A9A096]"
            >
              Describe a workbook, drop raw data, or ask for a formula.
            </motion.p>
          </div>

          {/* Focal glowing prompt box */}
          {composer}

          {/* Unboxed, airy inline suggestions directly on the open canvas */}
          <div className="w-full mt-5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1.5">
            {SUGGESTIONS.map((item, idx) => (
              <motion.button
                key={item.label}
                type="button"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.97 }}
                transition={{ duration: 0.28, delay: 0.26 + idx * 0.05 }}
                onClick={() => {
                  if (item.mode === 'analyze') {
                    setMode('analyze');
                    setPrompt(item.prompt);
                    fileInputRef.current?.click();
                  } else {
                    void submitPrompt(item.prompt, item.mode);
                  }
                }}
                className="group inline-flex items-center gap-2 px-3 py-2 rounded-full text-[13px] font-medium text-[#5B544C] dark:text-[#C5BCB2] hover:bg-[#EFEBE3]/80 dark:hover:bg-white/[0.06] hover:text-[#252422] dark:hover:text-[#F3F0EA] transition-colors cursor-pointer"
              >
                {renderSuggestionIcon(item.icon)}
                <span>{item.label}</span>
              </motion.button>
            ))}
          </div>

          {/* Open hairline list of recent workbooks (no outer card box) */}
          {recentProjects.length > 0 && (
            <div className="w-full mt-10">
              <div className="flex items-center justify-between px-1 pb-2 border-b border-[#E8E5DF] dark:border-[#33302B]">
                <span className="text-[12px] font-medium text-[#77746F] dark:text-[#9A9187]">
                  Recent workbooks
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate('projects')}
                  className="text-[12px] font-medium text-[#66625D] dark:text-[#B2ABA2] hover:text-[#C65D38] dark:hover:text-[#D4724F] transition-colors cursor-pointer"
                >
                  View all
                </button>
              </div>
              <div className="divide-y divide-[#E8E5DF]/75 dark:divide-[#2C2824]">
                {recentProjects.slice(0, 3).map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => onOpenProject(proj)}
                    className="w-full flex items-center justify-between gap-3 px-1.5 py-3 text-left hover:bg-[#EFEBE3]/45 dark:hover:bg-white/[0.03] transition-colors cursor-pointer group"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <FileSpreadsheet
                        className="w-4 h-4 text-[#9A9187] group-hover:text-[#C65D38] transition-colors shrink-0"
                        strokeWidth={1.75}
                      />
                      <span className="text-[13.5px] font-medium text-[#252422] dark:text-[#F3F0EA] truncate">
                        {proj.title}
                      </span>
                    </span>
                    <span className="flex items-center gap-2 shrink-0 text-[12px] text-[#77746F] dark:text-[#9A9187] tabular-nums">
                      <span>
                        {proj.sheetCount || proj.sheets.length}{' '}
                        {(proj.sheetCount || proj.sheets.length) === 1 ? 'tab' : 'tabs'}
                      </span>
                      <ArrowRight className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {historyDrawer}
      </div>
    );
  }

  return (
    <div className="relative min-h-[calc(100dvh-3.5rem)] w-full bg-[#FAF9F6] dark:bg-[#171614] text-[#252422] dark:text-[#F3F0EA] flex flex-col">
      <div className="w-full max-w-[780px] mx-auto flex-1 px-4 sm:px-6 pt-6 pb-40">
        <div className="flex items-center justify-between mb-6">
          <div className="inline-flex items-center gap-2 text-[13px] font-medium text-[#252422] dark:text-[#F3F0EA]">
            <OreSymbol size={18} />
            <span className="lowercase tracking-[-0.02em]">ore</span>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 text-[12.5px] text-[#77746F] dark:text-[#A9A096] hover:text-[#252422] dark:hover:text-[#F3F0EA] cursor-pointer"
            >
              <History className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>History</span>
            </button>
            <button
              type="button"
              onClick={startNewChat}
              className="inline-flex items-center gap-1.5 text-[12.5px] text-[#77746F] dark:text-[#A9A096] hover:text-[#252422] dark:hover:text-[#F3F0EA] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New chat</span>
            </button>
          </div>
        </div>

        <div className="space-y-7">
          {messages.map((msg, idx) =>
            msg.role === 'user' ? (
              <div key={msg.id} className="group flex flex-col items-end gap-1">
                {editingMsgId === msg.id ? (
                  <div className="w-full max-w-[82%] rounded-[18px] bg-white dark:bg-[#22201D] border border-[#E8E5DF] dark:border-[#33302B] p-3 space-y-2">
                    <textarea
                      id={`edit-message-${msg.id}`}
                      name="editMessage"
                      rows={2}
                      value={editingDraft}
                      onChange={(e) => setEditingDraft(e.target.value)}
                      className="w-full resize-none bg-transparent text-[14.5px] text-[#252422] dark:text-[#F3F0EA] focus:outline-none"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingMsgId(null)}
                        className="px-2.5 py-1 rounded-md text-[12px] text-[#77746F] hover:text-[#252422] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveEditedPrompt(idx)}
                        className="px-3 py-1 rounded-md bg-[#302A27] text-[#FAF9F6] text-[12px] font-medium cursor-pointer"
                      >
                        Send
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="max-w-[82%] rounded-[18px] bg-[#E8E5DF] dark:bg-[#2C2824] px-4 py-2.5 text-[14.5px] leading-[1.55] text-[#252422] dark:text-[#F3F0EA]">
                      {msg.attachmentName && (
                        <div className="mb-1 inline-flex items-center gap-1 text-[12px] text-[#77746F] dark:text-[#A9A096]">
                          <Paperclip className="w-3 h-3" />
                          <span>{msg.attachmentName}</span>
                        </div>
                      )}
                      <p className="whitespace-pre-wrap">{msg.text}</p>
                    </div>
                    {!loading && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMsgId(msg.id);
                          setEditingDraft(msg.text);
                        }}
                        className="opacity-0 group-hover:opacity-100 inline-flex items-center gap-1 px-1.5 text-[11.5px] text-[#77746F] hover:text-[#252422] dark:hover:text-[#F3F0EA] transition-opacity cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                    )}
                  </>
                )}
              </div>
            ) : (
              <div key={msg.id} className="group flex items-start gap-3">
                <div className="pt-0.5 shrink-0">
                  {msg.streaming ? <OreLoader size={22} /> : <OreSymbol size={22} />}
                </div>
                <div className="flex-1 min-w-0">
                  <OreResponseContent
                    text={msg.text}
                    error={msg.error}
                    isStreaming={msg.streaming}
                  />
                  {msg.workbook && (
                    <div className="ore-reveal">
                      <WorkbookInlinePreview
                        workbook={msg.workbook}
                        currency={currency}
                        onOpenInEditor={() =>
                          onImportWorkbook(msg.workbook!, msg.workbook!.filename || msg.workbook!.title)
                        }
                        onExportXlsx={() => void handleExportXlsx(msg.workbook!)}
                        onExportCsv={(sIdx) => handleExportCsv(msg.workbook!, sIdx)}
                      />
                    </div>
                  )}
                  {!msg.streaming && !loading && (
                    <div
                      className={`mt-2 flex items-center gap-1 transition-opacity ${
                        msg.feedback || copiedMsgId === msg.id
                          ? 'opacity-100'
                          : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'
                      }`}
                    >
                      {!msg.error && (
                        <button
                          type="button"
                          onClick={() => handleCopyResponse(msg.id, msg.text)}
                          title="Copy response"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] text-[#77746F] hover:text-[#252422] hover:bg-[#F2EDE6]/80 dark:hover:text-[#F3F0EA] dark:hover:bg-[#2A2723] transition-colors cursor-pointer"
                        >
                          {copiedMsgId === msg.id ? (
                            <Check className="w-3 h-3 text-[#24573E]" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          <span>{copiedMsgId === msg.id ? 'Copied' : 'Copy'}</span>
                        </button>
                      )}
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => void handleRegenerate(idx)}
                          title="Regenerate response"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11.5px] text-[#77746F] hover:text-[#252422] hover:bg-[#F2EDE6]/80 dark:hover:text-[#F3F0EA] dark:hover:bg-[#2A2723] transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Regenerate</span>
                        </button>
                      )}
                      {!msg.error && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleFeedback(msg.id, 'up')}
                            title="Helpful response"
                            aria-label="Helpful response"
                            className={`inline-flex items-center justify-center p-1.5 rounded-md transition-colors cursor-pointer ${
                              msg.feedback === 'up'
                                ? 'text-[#24573E] bg-[#EDF5F0] dark:bg-[#1D2B24]'
                                : 'text-[#77746F] hover:text-[#252422] hover:bg-[#F2EDE6]/80 dark:hover:text-[#F3F0EA] dark:hover:bg-[#2A2723]'
                            }`}
                          >
                            <ThumbsUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleFeedback(msg.id, 'down')}
                            title="Needs improvement"
                            aria-label="Needs improvement"
                            className={`inline-flex items-center justify-center p-1.5 rounded-md transition-colors cursor-pointer ${
                              msg.feedback === 'down'
                                ? 'text-[#A33B2E] bg-[#FBF1EE] dark:bg-[#2E201D]'
                                : 'text-[#77746F] hover:text-[#252422] hover:bg-[#F2EDE6]/80 dark:hover:text-[#F3F0EA] dark:hover:bg-[#2A2723]'
                            }`}
                          >
                            <ThumbsDown className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )
          )}

          {loading && !streamingMsgId && (
            <div className="flex items-center gap-3 ore-reveal">
              <OreLoader size={22} />
              <span className="text-[14px] text-[#77746F] dark:text-[#A9A096]">
                {statusText || 'Understanding your request...'}
              </span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      <div className="sticky bottom-0 left-0 right-0 bg-[#FAF9F6]/95 dark:bg-[#171614]/95 pt-4 pb-5 px-4 sm:px-6 border-t border-transparent">
        <div className="max-w-[780px] mx-auto">{composer}</div>
      </div>

      {historyDrawer}
    </div>
  );
}
