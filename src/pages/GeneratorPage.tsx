import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Save,
  Download,
  ChevronDown,
  Plus,
  Trash2,
  Bold,
  Italic,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Send,
  Database,
  X,
  FileDown,
  Undo2,
  Redo2,
} from 'lucide-react';
import type {
  ColumnFormat,
  DataDumpItem,
  UserProfile,
  UsernameEntry,
  Workbook,
  Worksheet,
} from '../types/sheetcraft';
import { colIndexToLetter, evaluateCellValue, formatDisplayValue } from '../lib/formulaEngine';
import { exportSheetToCsv, exportWorkbookToXlsx } from '../lib/excelExport';
import { searchUsers, sendSharedSpreadsheet } from '../lib/firebase';
import { OreLoader, OreSymbol } from '../components/ui/OreLogo';

interface GeneratorPageProps {
  user: UserProfile;
  workbook: Workbook;
  activeProjectId?: string;
  dataDumps: DataDumpItem[];
  onWorkbookChange: (next: Workbook) => void;
  onSaveProject: (wb: Workbook) => Promise<void>;
  onToast: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function GeneratorPage({
  user,
  workbook,
  dataDumps,
  onWorkbookChange,
  onSaveProject,
  onToast,
}: GeneratorPageProps) {
  const [activeSheetIdx, setActiveSheetIdx] = useState(0);
  const [selected, setSelected] = useState<{ r: number; c: number }>({ r: 0, c: 0 });
  const [editing, setEditing] = useState<{ r: number; c: number } | null>(null);
  const [draft, setDraft] = useState('');
  const [saving, setSaving] = useState(false);
  const [undoStack, setUndoStack] = useState<Workbook[]>([]);
  const [redoStack, setRedoStack] = useState<Workbook[]>([]);
  const [dirty, setDirty] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!exportOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (exportMenuRef.current && !exportMenuRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExportOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      window.removeEventListener('keydown', onEsc);
    };
  }, [exportOpen]);

  // AI Modifier
  const [aiPrompt, setAiPrompt] = useState('');
  const [modifying, setModifying] = useState(false);

  // Data Dump insertion modal
  const [dumpModalOpen, setDumpModalOpen] = useState(false);
  const [dumpMode, setDumpMode] = useState<'new_sheet' | 'append' | 'replace'>('new_sheet');
  const [selectedDumpId, setSelectedDumpId] = useState<string>('');
  const [dumpInserting, setDumpInserting] = useState(false);

  // Share modal
  const [shareOpen, setShareOpen] = useState(false);
  const [recipientQuery, setRecipientQuery] = useState('');
  const [recipientMatches, setRecipientMatches] = useState<UsernameEntry[]>([]);
  const [chosenRecipient, setChosenRecipient] = useState<UsernameEntry | null>(null);
  const [shareNote, setShareNote] = useState('');
  const [sendingShare, setSendingShare] = useState(false);

  const safeSheetIdx = Math.min(activeSheetIdx, Math.max(0, workbook.sheets.length - 1));
  const activeSheet: Worksheet = workbook.sheets[safeSheetIdx] || workbook.sheets[0];
  const maxTabs = user.plan === 'premium' ? 8 : 4;

  useEffect(() => {
    setDraft(activeSheet?.rows[selected.r]?.[selected.c] ?? '');
  }, [selected, activeSheet]);

  // Live recipient search inside Share modal
  useEffect(() => {
    if (!shareOpen || recipientQuery.trim().length < 1) {
      setRecipientMatches([]);
      return;
    }
    const timer = window.setTimeout(() => {
      searchUsers(recipientQuery, user.uid).then(setRecipientMatches);
    }, 200);
    return () => window.clearTimeout(timer);
  }, [recipientQuery, shareOpen, user.uid]);

  const cellKey = `${selected.r}:${selected.c}`;
  const activeStyle = activeSheet?.cellStyles?.[cellKey] || {};
  const formulaRef = `${colIndexToLetter(selected.c)}${selected.r + 2}`;

  const pushWorkbookChange = (next: Workbook) => {
    setUndoStack((h) => [...h.slice(-19), JSON.parse(JSON.stringify(workbook))]);
    setRedoStack([]);
    setDirty(true);
    onWorkbookChange(next);
  };

  const handleUndo = () => {
    if (!undoStack.length) return;
    const prev = undoStack[undoStack.length - 1];
    setRedoStack((r) => [...r.slice(-19), JSON.parse(JSON.stringify(workbook))]);
    setUndoStack((h) => h.slice(0, -1));
    setDirty(true);
    onWorkbookChange(prev);
  };

  const handleRedo = () => {
    if (!redoStack.length) return;
    const next = redoStack[redoStack.length - 1];
    setUndoStack((h) => [...h.slice(-19), JSON.parse(JSON.stringify(workbook))]);
    setRedoStack((r) => r.slice(0, -1));
    setDirty(true);
    onWorkbookChange(next);
  };

  const updateActiveSheet = (updater: (sheet: Worksheet) => Worksheet) => {
    const nextSheets = workbook.sheets.map((s, idx) => (idx === safeSheetIdx ? updater(s) : s));
    pushWorkbookChange({ ...workbook, sheets: nextSheets });
  };

  const commitCell = (r: number, c: number, val: string) => {
    const current = activeSheet?.rows[r]?.[c] ?? '';
    if (current === val) return;
    updateActiveSheet((sheet) => ({
      ...sheet,
      rows: sheet.rows.map((row, rIdx) =>
        rIdx === r ? row.map((cell, cIdx) => (cIdx === c ? val : cell)) : row
      ),
    }));
  };

  const toggleStyle = (key: 'bold' | 'italic') => {
    updateActiveSheet((sheet) => ({
      ...sheet,
      cellStyles: {
        ...(sheet.cellStyles || {}),
        [cellKey]: {
          ...(sheet.cellStyles?.[cellKey] || {}),
          [key]: !sheet.cellStyles?.[cellKey]?.[key],
        },
      },
    }));
  };

  const setAlign = (align: 'left' | 'center' | 'right') => {
    updateActiveSheet((sheet) => ({
      ...sheet,
      cellStyles: {
        ...(sheet.cellStyles || {}),
        [cellKey]: { ...(sheet.cellStyles?.[cellKey] || {}), align },
      },
    }));
  };

  const setColFormat = (cIdx: number, fmt: ColumnFormat) => {
    updateActiveSheet((sheet) => ({
      ...sheet,
      columns: sheet.columns.map((col, i) => (i === cIdx ? { ...col, format: fmt } : col)),
    }));
  };

  const addRow = () => {
    updateActiveSheet((sheet) => ({
      ...sheet,
      rows: [...sheet.rows, new Array(sheet.columns.length).fill('')],
    }));
  };

  const addColumn = () => {
    updateActiveSheet((sheet) => {
      const idx = sheet.columns.length;
      return {
        ...sheet,
        columns: [
          ...sheet.columns,
          { key: `col_${idx}`, header: `Column ${colIndexToLetter(idx)}`, width: 16, format: 'text' },
        ],
        rows: sheet.rows.map((row) => [...row, '']),
      };
    });
  };

  const addTab = () => {
    if (workbook.sheets.length >= maxTabs) {
      onToast(
        'info',
        'Tab limit reached',
        user.plan === 'premium' ? 'Maximum 8 linked worksheets.' : 'Free accounts support up to 4 tabs. Review Premium for up to 8.'
      );
      return;
    }
    const newTab: Worksheet = {
      name: `Sheet ${workbook.sheets.length + 1}`,
      columns: [
        { key: 'a', header: 'Item', width: 20, format: 'text' },
        { key: 'b', header: 'Value', width: 15, format: 'number' },
        { key: 'c', header: 'Notes', width: 22, format: 'text' },
      ],
      rows: [
        ['', '', ''],
        ['', '', ''],
        ['Total', '=SUM(B2:B3)', ''],
      ],
    };
    const nextSheets = [...workbook.sheets, newTab];
    onWorkbookChange({ ...workbook, sheets: nextSheets });
    setActiveSheetIdx(nextSheets.length - 1);
  };

  const removeActiveTab = () => {
    if (workbook.sheets.length <= 1) return;
    const nextSheets = workbook.sheets.filter((_, idx) => idx !== safeSheetIdx);
    onWorkbookChange({ ...workbook, sheets: nextSheets });
    setActiveSheetIdx(Math.max(0, safeSheetIdx - 1));
  };

  const runAiInstruction = async (instructionText: string) => {
    const clean = instructionText.trim();
    if (clean.length < 2 || modifying) return;
    setModifying(true);
    try {
      const res = await fetch('/api/spreadsheets/modify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instruction: clean,
          workbook,
          maxSheets: maxTabs,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Modification failed.');
      pushWorkbookChange(data.workbook);
      setAiPrompt('');
      onToast('success', 'ore updated workbook', 'Applied your instruction cleanly.');
    } catch (err: unknown) {
      onToast('error', 'Modification failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setModifying(false);
    }
  };

  const handleAiModify = async () => {
    await runAiInstruction(aiPrompt);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const isMod = e.metaKey || e.ctrlKey;
      if (!isMod) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA';

      if (e.key.toLowerCase() === 's') {
        e.preventDefault();
        void onSaveProject(workbook).then(() => setDirty(false));
      } else if (!isTyping && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleInsertDump = async () => {
    const dump = dataDumps.find((d) => d.id === selectedDumpId);
    if (!dump) {
      onToast('error', 'Select saved notes', 'Choose an item from Data Bump first.');
      return;
    }
    setDumpInserting(true);
    try {
      const res = await fetch('/api/spreadsheets/analyze-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawData: dump.rawContent,
          instruction: dump.instruction,
          currency: user.defaultCurrency || 'USD',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to parse dump.');
      const incomingSheet: Worksheet = data.workbook.sheets[0];
      if (dumpMode === 'new_sheet') {
        const nextSheets = [...workbook.sheets, incomingSheet].slice(0, maxTabs);
        onWorkbookChange({ ...workbook, sheets: nextSheets });
        setActiveSheetIdx(nextSheets.length - 1);
      } else if (dumpMode === 'replace') {
        updateActiveSheet(() => incomingSheet);
      } else {
        updateActiveSheet((sheet) => ({
          ...sheet,
          rows: [...sheet.rows, ...incomingSheet.rows.map((r) => sheet.columns.map((_, i) => r[i] ?? ''))],
        }));
      }
      setDumpModalOpen(false);
      onToast('success', 'Data Bump inserted', `Added to your sheet.`);
    } catch (err: unknown) {
      onToast('error', 'Insert failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setDumpInserting(false);
    }
  };

  const handleSendShare = async () => {
    if (!chosenRecipient) {
      onToast('error', 'Choose a recipient', 'Search by name or @username first.');
      return;
    }
    setSendingShare(true);
    try {
      await sendSharedSpreadsheet({
        fromUid: user.uid,
        fromName: user.displayName,
        fromUsername: user.username || '',
        toUid: chosenRecipient.uid,
        toName: chosenRecipient.displayName,
        toUsername: chosenRecipient.handle,
        title: workbook.title,
        filename: workbook.filename,
        category: workbook.category,
        note: shareNote.trim(),
        sheets: workbook.sheets,
      });
      setShareOpen(false);
      setShareNote('');
      setChosenRecipient(null);
      setRecipientQuery('');
      onToast('success', 'Spreadsheet sent', `Delivered to @${chosenRecipient.handle}.`);
    } catch (err: unknown) {
      onToast('error', 'Could not send sheet', err instanceof Error ? err.message : 'Verify your email first.');
    } finally {
      setSendingShare(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSaveProject(workbook);
      setDirty(false);
    } finally {
      setSaving(false);
    }
  };

  const totalFormulasCount = useMemo(
    () => activeSheet.rows.flat().filter((c) => String(c).startsWith('=')).length,
    [activeSheet]
  );

  return (
    <div className="flex flex-col h-[calc(100dvh-3.5rem)] bg-[var(--sc-bg)] overflow-x-hidden">
      {/* Top Workbook Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 py-2 border-b border-[var(--sc-border)] bg-[var(--sc-surface)]">
        <div className="flex items-center gap-2 min-w-0 flex-1 basis-[180px]">
          <input
            type="text"
            value={workbook.title}
            onChange={(e) => {
              const title = e.target.value;
              const slug = title.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'Workbook';
              onWorkbookChange({ ...workbook, title, filename: `${slug}.xlsx` });
            }}
            aria-label="Workbook title"
            className="sc-type-body font-bold text-[var(--sc-text)] bg-transparent border border-transparent hover:border-[var(--sc-border)] focus:border-[#302A27] dark:focus:border-[#B77958] rounded-lg px-2 py-1 focus:outline-none min-w-0 flex-1 max-w-[304px]"
          />
          <span className="hidden md:inline sc-type-caption text-[var(--sc-text-muted)] truncate tabular-nums">
            {workbook.sheets.length} tabs, {activeSheet.rows.length} rows, {totalFormulasCount} formulas
          </span>
          <span className="hidden sm:inline text-[11.5px] text-[var(--sc-text-subtle)] tabular-nums shrink-0">
            {saving ? 'Saving...' : dirty ? 'Unsaved' : 'Saved'}
          </span>
        </div>

        <div className="w-full sm:w-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
          <div className="inline-flex items-center rounded-lg border border-[var(--sc-border)] bg-[var(--sc-surface)] overflow-hidden">
            <button
              type="button"
              onClick={handleUndo}
              disabled={undoStack.length === 0}
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
              className="w-8 h-8 flex items-center justify-center text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] disabled:opacity-35 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <span className="w-px h-4 bg-[var(--sc-border)]" />
            <button
              type="button"
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              title="Redo (Ctrl+Shift+Z)"
              aria-label="Redo"
              className="w-8 h-8 flex items-center justify-center text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] disabled:opacity-35 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setDumpModalOpen(true)}
            className="h-8 px-3 rounded-lg border border-[var(--sc-border)] sc-type-caption font-medium text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Database className="w-3.5 h-3.5 text-[var(--sc-text-muted)]" />
            <span>Insert Data</span>
          </button>

          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="h-8 px-3 rounded-lg border border-[var(--sc-border)] sc-type-caption font-medium text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
          >
            <Send className="w-3.5 h-3.5 text-[var(--sc-text-muted)]" />
            <span>Share</span>
          </button>

          <div ref={exportMenuRef} className="relative">
            <button
              type="button"
              onClick={() => setExportOpen((v) => !v)}
              aria-expanded={exportOpen}
              className="h-8 px-3 rounded-lg border border-[var(--sc-border)] sc-type-caption font-medium text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[var(--sc-text-muted)]" />
              <span>Export</span>
              <ChevronDown className="w-3 h-3 text-[var(--sc-text-muted)]" />
            </button>
            {exportOpen && (
              <div className="absolute right-0 mt-1.5 w-[188px] rounded-xl border border-[var(--sc-border)] bg-[var(--sc-surface)] shadow-lg p-1 z-40">
                <button
                  type="button"
                  onClick={async () => {
                    setExportOpen(false);
                    await exportWorkbookToXlsx(workbook, user.defaultCurrency || 'USD');
                    onToast('success', 'Excel exported', `Downloaded ${workbook.filename}`);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[12px] text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] cursor-pointer text-left"
                >
                  <Download className="w-3.5 h-3.5 text-[#C65D38]" />
                  <span>Excel workbook (.xlsx)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setExportOpen(false);
                    exportSheetToCsv(workbook.sheets, safeSheetIdx, workbook.filename, user.defaultCurrency || 'USD');
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-[12px] text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] cursor-pointer text-left"
                >
                  <FileDown className="w-3.5 h-3.5 text-[var(--sc-text-muted)]" />
                  <span>Active sheet (.csv)</span>
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="h-8 px-3.5 rounded-lg bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] sc-type-caption font-semibold hover:opacity-90 inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Saving...' : 'Save'}</span>
          </button>
        </div>
      </div>

      {/* Formatting Toolbar */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2 px-3 sm:px-4 py-2 border-b border-[var(--sc-border)] bg-[var(--sc-bg-subtle)]/65">
        <div className="flex items-center gap-1 overflow-x-auto sc-scroll max-w-full pb-0.5 sm:pb-0">
          <button
            type="button"
            onClick={() => toggleStyle('bold')}
            className={`w-8 h-8 flex items-center justify-center rounded-md cursor-pointer ${activeStyle.bold ? 'bg-[#F2EDE6] dark:bg-white/10 text-[#C65D38]' : 'text-[var(--sc-text-muted)] hover:bg-[var(--sc-surface-muted)]'}`}
            title="Bold"
          >
            <Bold className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => toggleStyle('italic')}
            className={`w-8 h-8 flex items-center justify-center rounded-md cursor-pointer ${activeStyle.italic ? 'bg-[#F2EDE6] dark:bg-white/10 text-[#C65D38]' : 'text-[var(--sc-text-muted)] hover:bg-[var(--sc-surface-muted)]'}`}
            title="Italic"
          >
            <Italic className="w-4 h-4" />
          </button>
          <span className="w-px h-4 bg-[var(--sc-border)] mx-1" />
          <button
            type="button"
            onClick={() => setAlign('left')}
            className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--sc-text-muted)] hover:bg-[var(--sc-surface-muted)] cursor-pointer"
            title="Align left"
          >
            <AlignLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setAlign('center')}
            className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--sc-text-muted)] hover:bg-[var(--sc-surface-muted)] cursor-pointer"
            title="Align center"
          >
            <AlignCenter className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setAlign('right')}
            className="w-8 h-8 flex items-center justify-center rounded-md text-[var(--sc-text-muted)] hover:bg-[var(--sc-surface-muted)] cursor-pointer"
            title="Align right"
          >
            <AlignRight className="w-4 h-4" />
          </button>
          <span className="w-px h-4 bg-[var(--sc-border)] mx-1" />
          <select
            value={activeSheet.columns[selected.c]?.format || 'text'}
            onChange={(e) => setColFormat(selected.c, e.target.value as ColumnFormat)}
            aria-label="Column number format"
            className="h-8 px-2 rounded-md border border-[var(--sc-border)] bg-[var(--sc-surface)] sc-type-caption text-[var(--sc-text)]"
          >
            <option value="text">Text</option>
            <option value="currency">Currency</option>
            <option value="number">Number</option>
            <option value="percent">Percent</option>
            <option value="date">Date</option>
          </select>
          <button
            type="button"
            onClick={addRow}
            className="h-8 px-2 ml-1 rounded-md border border-[var(--sc-border)] bg-[var(--sc-surface)] sc-type-caption font-medium text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] cursor-pointer"
          >
            + Row
          </button>
          <button
            type="button"
            onClick={addColumn}
            className="h-8 px-2 rounded-md border border-[var(--sc-border)] bg-[var(--sc-surface)] sc-type-caption font-medium text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] cursor-pointer"
          >
            + Col
          </button>
        </div>

        {/* ore AI Follow-up modifier bar */}
        <div className="flex items-center gap-2 w-full sm:flex-1 sm:max-w-md min-w-0">
          <div className="relative flex-1">
            <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2">
              <OreSymbol size={15} />
            </span>
            <input
              type="text"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleAiModify()}
              placeholder="Ask ore to modify sheet (e.g. add tax column)"
              className="w-full h-8 pl-8 pr-3 rounded-full border border-[#E5DDD2] dark:border-[#3F3A36] bg-[#FAF8F4] dark:bg-[#292725] sc-type-caption font-sans text-[#292725] dark:text-[#FAF8F4] placeholder:text-[#8E867D] focus:outline-none focus:border-[#C76542]"
            />
          </div>
          <button
            type="button"
            disabled={modifying || !aiPrompt.trim()}
            onClick={handleAiModify}
            className="h-8 px-4 rounded-full bg-[#292725] dark:bg-[#C76542] text-[#FAF8F4] sc-type-caption font-semibold hover:opacity-92 disabled:opacity-45 inline-flex items-center gap-1.5 cursor-pointer"
          >
            {modifying ? <OreLoader size={14} /> : 'Apply'}
          </button>
        </div>
      </div>

      {/* Formula Bar */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-[var(--sc-border)] bg-[var(--sc-surface)]">
        <div className="w-12 h-8 rounded-md bg-[var(--sc-bg-subtle)] border border-[var(--sc-border)] flex items-center justify-center font-mono sc-type-caption font-semibold text-[var(--sc-text)] shrink-0">
          {formulaRef}
        </div>
        <span className="font-mono italic font-bold sc-type-body text-[#C65D38] dark:text-[#D4724F] px-1">fx</span>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => commitCell(selected.r, selected.c, draft)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              commitCell(selected.r, selected.c, draft);
              setEditing(null);
            }
          }}
          className={`flex-1 h-8 px-2 rounded-md border border-transparent focus:border-[#302A27] dark:focus:border-[#B77958] bg-transparent sc-type-caption text-[var(--sc-text)] focus:outline-none ${
            draft.startsWith('=') ? 'font-mono' : 'font-sans'
          }`}
          placeholder="Enter text, number, or Excel formula starting with ="
        />
        <div className="hidden lg:flex items-center gap-1 shrink-0">
          <button
            type="button"
            disabled={modifying}
            onClick={() =>
              void runAiInstruction(
                `On sheet "${activeSheet.name}", generate the best live Excel formula for cell ${formulaRef} (column "${activeSheet.columns[selected.c]?.header || colIndexToLetter(selected.c)}").`
              )
            }
            className="inline-flex items-center gap-1 h-7 px-2.5 rounded-md border border-[var(--sc-border)] text-[11px] text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] cursor-pointer disabled:opacity-45"
          >
            <OreSymbol size={12} />
            <span>Formula {formulaRef}</span>
          </button>
          <button
            type="button"
            disabled={modifying}
            onClick={() =>
              void runAiInstruction(
                `On sheet "${activeSheet.name}", check for formula or formatting errors and fix them while keeping valid data intact.`
              )
            }
            className="h-7 px-2.5 rounded-md border border-[var(--sc-border)] text-[11px] text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] cursor-pointer disabled:opacity-45"
          >
            Fix errors
          </button>
        </div>
      </div>

      {/* Main Editable Grid */}
      <div className="flex-1 overflow-auto sc-scroll bg-[var(--sc-bg)]">
        <table className="w-full border-collapse min-w-[680px] sc-type-caption">
          <thead className="sticky top-0 z-10">
            <tr className="bg-[var(--sc-bg-subtle)]">
              <th className="w-12 border-b border-r border-[var(--sc-border)] sc-type-caption font-medium text-[var(--sc-text-subtle)] py-1" />
              {activeSheet.columns.map((col, cIdx) => (
                <th
                  key={col.key || cIdx}
                  className={`border-b border-r border-[var(--sc-border)] py-1 px-2 sc-type-caption font-semibold text-center ${
                    selected.c === cIdx
                      ? 'bg-[#F2EDE6] dark:bg-white/10 text-[#C65D38] dark:text-[#D4724F]'
                      : 'text-[var(--sc-text-muted)]'
                  }`}
                >
                  {colIndexToLetter(cIdx)}
                </th>
              ))}
            </tr>
            <tr className="bg-[var(--sc-surface-muted)]">
              <td className="border-b border-r border-[var(--sc-border)] text-center sc-type-caption text-[var(--sc-text-subtle)] tabular-nums py-2">
                1
              </td>
              {activeSheet.columns.map((col, cIdx) => (
                <td key={col.key || cIdx} className="border-b border-r border-[var(--sc-border)] px-1 py-1">
                  <input
                    type="text"
                    value={col.header}
                    onChange={(e) => {
                      const val = e.target.value;
                      updateActiveSheet((s) => ({
                        ...s,
                        columns: s.columns.map((c, i) => (i === cIdx ? { ...c, header: val } : c)),
                      }));
                    }}
                    className="w-full bg-transparent px-2 py-1 sc-type-caption font-semibold text-[var(--sc-text)] focus:outline-none focus:bg-[var(--sc-surface)] rounded"
                  />
                </td>
              ))}
            </tr>
          </thead>
          <tbody>
            {activeSheet.rows.map((row, rIdx) => (
              <tr key={rIdx}>
                <td
                  className={`border-b border-r border-[var(--sc-border)] text-center sc-type-caption tabular-nums py-2 select-none ${
                    selected.r === rIdx
                      ? 'bg-[#F2EDE6] dark:bg-white/10 text-[#C65D38] dark:text-[#D4724F] font-bold'
                      : 'bg-[var(--sc-bg-subtle)] text-[var(--sc-text-subtle)]'
                  }`}
                >
                  {rIdx + 2}
                </td>
                {activeSheet.columns.map((col, cIdx) => {
                  const raw = row[cIdx] ?? '';
                  const isSel = selected.r === rIdx && selected.c === cIdx;
                  const isEd = editing?.r === rIdx && editing?.c === cIdx;
                  const style = activeSheet.cellStyles?.[`${rIdx}:${cIdx}`] || {};
                  const computed = evaluateCellValue(workbook.sheets, safeSheetIdx, rIdx, cIdx);
                  const display = formatDisplayValue(computed, col.format, user.defaultCurrency || 'USD');
                  const defaultAlign = col.format === 'currency' || col.format === 'number' || col.format === 'percent' ? 'right' : 'left';
                  const align = style.align || defaultAlign;

                  return (
                    <td
                      key={cIdx}
                      onClick={() => setSelected({ r: rIdx, c: cIdx })}
                      onDoubleClick={() => {
                        setSelected({ r: rIdx, c: cIdx });
                        setEditing({ r: rIdx, c: cIdx });
                      }}
                      className={`relative border-b border-r border-[var(--sc-border)] px-2 py-2 cursor-cell tabular-nums ${
                        align === 'center' ? 'text-center' : align === 'right' ? 'text-right' : 'text-left'
                      } ${style.bold ? 'font-bold' : ''} ${style.italic ? 'italic' : ''}`}
                    >
                      {isEd ? (
                        <input
                          autoFocus
                          type="text"
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          onBlur={() => {
                            commitCell(rIdx, cIdx, draft);
                            setEditing(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              commitCell(rIdx, cIdx, draft);
                              setEditing(null);
                              if (rIdx < activeSheet.rows.length - 1) setSelected({ r: rIdx + 1, c: cIdx });
                            } else if (e.key === 'Escape') {
                              setDraft(raw);
                              setEditing(null);
                            }
                          }}
                          className={`w-full bg-transparent focus:outline-none text-[var(--sc-text)] ${
                            draft.startsWith('=') ? 'font-mono' : 'font-sans'
                          }`}
                        />
                      ) : (
                        <span className={raw.startsWith('=') ? 'text-[#302A27] dark:text-[#E8DFD5]' : 'text-[var(--sc-text)]'}>
                          {display || '\u00A0'}
                        </span>
                      )}

                      {isSel && (
                        <div className="absolute inset-[-1px] border-2 border-[#302A27] dark:border-[#B77958] pointer-events-none z-10">
                          <span className="absolute -right-[4px] -bottom-[4px] w-2 h-2 rounded-full bg-[#302A27] border border-white" />
                        </div>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Bottom Worksheet Tabs */}
      <div className="flex items-center justify-between gap-2 px-4 py-2 border-t border-[var(--sc-border)] bg-[var(--sc-bg-subtle)] overflow-x-auto sc-scroll">
        <div className="flex items-center gap-2">
          {workbook.sheets.map((s, idx) => (
            <button
              key={`${s.name}-${idx}`}
              type="button"
              onClick={() => {
                setActiveSheetIdx(idx);
                setSelected({ r: 0, c: 0 });
                setEditing(null);
              }}
              className={`h-8 px-4 rounded-lg sc-type-caption font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                idx === safeSheetIdx
                  ? 'bg-[var(--sc-surface)] border border-[var(--sc-border)] text-[#C65D38] dark:text-[#D4724F] shadow-sm'
                  : 'text-[var(--sc-text-muted)] hover:text-[var(--sc-text)]'
              }`}
            >
              {s.name}
            </button>
          ))}
          <button
            type="button"
            onClick={addTab}
            className="h-8 px-2 rounded-lg sc-type-caption font-medium text-[var(--sc-text-muted)] hover:bg-[var(--sc-surface)] hover:text-[var(--sc-text)] inline-flex items-center gap-1 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New tab
          </button>
          {workbook.sheets.length > 1 && (
            <button
              type="button"
              onClick={removeActiveTab}
              title="Delete active tab"
              className="w-8 h-8 flex items-center justify-center rounded-lg text-[var(--sc-text-subtle)] hover:text-red-600 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
        <span className="sc-type-caption text-[var(--sc-text-muted)] whitespace-nowrap tabular-nums">
          {workbook.sheets.length} / {maxTabs} tabs
        </span>
      </div>

      {/* Insert Data Dump Modal */}
      {dumpModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45" onClick={() => setDumpModalOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="sc-type-body font-bold text-[var(--sc-text)]">Insert from Data Bump</h3>
              <button type="button" onClick={() => setDumpModalOpen(false)} className="w-8 h-8 flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            {dataDumps.length === 0 ? (
              <p className="sc-type-body text-[var(--sc-text-muted)]">Nothing saved yet. Paste your notes or files on the Data Bump page first.</p>
            ) : (
              <>
                <select
                  value={selectedDumpId}
                  onChange={(e) => setSelectedDumpId(e.target.value)}
                  className="w-full h-10 px-4 rounded-xl border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] sc-type-body text-[var(--sc-text)]"
                >
                  <option value="">Choose saved notes...</option>
                  {dataDumps.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.title}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-3 gap-2">
                  {(['new_sheet', 'append', 'replace'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setDumpMode(mode)}
                      className={`h-10 rounded-xl border sc-type-caption font-semibold capitalize cursor-pointer ${
                        dumpMode === mode
                          ? 'border-[#302A27] dark:border-[#B77958] bg-[#F2EDE6] dark:bg-white/10 text-[#C65D38]'
                          : 'border-[var(--sc-border)] text-[var(--sc-text-muted)]'
                      }`}
                    >
                      {mode.replace('_', ' ')}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={dumpInserting}
                  onClick={handleInsertDump}
                  className="w-full h-10 rounded-full bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] sc-type-body font-semibold cursor-pointer disabled:opacity-50"
                >
                  {dumpInserting ? 'Structuring & inserting...' : 'Insert into workbook'}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Send to User Modal */}
      {shareOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45" onClick={() => setShareOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="sc-type-body font-bold text-[var(--sc-text)]">Send Spreadsheet</h3>
              <button type="button" onClick={() => setShareOpen(false)} className="w-8 h-8 flex items-center justify-center cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={recipientQuery}
              onChange={(e) => {
                setRecipientQuery(e.target.value);
                setChosenRecipient(null);
              }}
              placeholder="Search name or @username"
              className="w-full h-10 px-4 rounded-xl border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] sc-type-body font-sans text-[var(--sc-text)]"
            />
            {recipientMatches.length > 0 && !chosenRecipient && (
              <ul className="border border-[var(--sc-border)] rounded-xl divide-y divide-[var(--sc-border)] max-h-40 overflow-y-auto">
                {recipientMatches.map((m) => (
                  <li key={m.handle}>
                    <button
                      type="button"
                      onClick={() => {
                        setChosenRecipient(m);
                        setRecipientQuery(`@${m.handle}`);
                      }}
                      className="w-full px-4 py-2 text-left hover:bg-[var(--sc-bg-subtle)] sc-type-caption cursor-pointer"
                    >
                      <span className="font-semibold text-[var(--sc-text)]">{m.displayName}</span>{' '}
                      <span className="text-[var(--sc-text-muted)]">@{m.handle}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <textarea
              rows={2}
              value={shareNote}
              onChange={(e) => setShareNote(e.target.value)}
              placeholder="Optional note for recipient..."
              className="w-full rounded-xl border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] px-4 py-2 sc-type-body font-sans text-[var(--sc-text)] resize-none"
            />
            <button
              type="button"
              disabled={sendingShare || !chosenRecipient}
              onClick={handleSendShare}
              className="w-full h-10 rounded-full bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] sc-type-body font-semibold cursor-pointer disabled:opacity-45"
            >
              {sendingShare ? 'Sending...' : 'Send Workbook'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
