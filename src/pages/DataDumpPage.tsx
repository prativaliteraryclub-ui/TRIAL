import { useMemo, useRef, useState } from 'react';
import {
  FileText,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { DataDumpItem, UserProfile, Workbook } from '../types/sheetcraft';
import { OreLoader, OreSymbol } from '../components/ui/OreLogo';
import { formatShortDate } from '../lib/activity';
import { useDebounce } from '../hooks/useDebounce';

interface DataDumpPageProps {
  user: UserProfile;
  dataDumps: DataDumpItem[];
  onSaveDump: (
    title: string,
    rawContent: string,
    sourceType: DataDumpItem['sourceType'],
    instruction?: string
  ) => Promise<void>;
  onDeleteDump: (id: string) => Promise<void>;
  onOpenWorkbook: (wb: Workbook) => void;
  onToast: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

function guessSourceType(raw: string, ext?: string): DataDumpItem['sourceType'] {
  if (ext === 'csv') return 'csv';
  if (ext === 'tsv') return 'tsv';
  if (ext === 'json') return 'json';
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') || trimmed.startsWith('[')) return 'json';
  if (trimmed.includes('\t')) return 'tsv';
  if (trimmed.includes(',')) return 'csv';
  return 'text';
}

export function DataDumpPage({
  user,
  dataDumps,
  onSaveDump,
  onDeleteDump,
  onOpenWorkbook,
  onToast,
}: DataDumpPageProps) {
  const [title, setTitle] = useState('');
  const [rawContent, setRawContent] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [formattingNow, setFormattingNow] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [dragging, setDragging] = useState(false);
  const [openItem, setOpenItem] = useState<DataDumpItem | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const debouncedSearch = useDebounce(searchQuery, 180);

  const filteredItems = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return dataDumps;
    return dataDumps.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.rawContent.toLowerCase().includes(q) ||
        (item.instruction || '').toLowerCase().includes(q)
    );
  }, [dataDumps, debouncedSearch]);

  const handleFile = (file: File) => {
    if (file.size > 2 * 1024 * 1024) {
      onToast('error', 'File is too large', 'Please pick a file under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const content = String(reader.result || '').trim();
      if (!content) {
        onToast('error', 'Empty file', 'This file has no text inside.');
        return;
      }
      const ext = file.name.split('.').pop()?.toLowerCase();
      setSaving(true);
      try {
        await onSaveDump(
          file.name.replace(/\.[^.]+$/, ''),
          content,
          guessSourceType(content, ext)
        );
        onToast('success', 'Saved to Data Bump', file.name);
      } finally {
        setSaving(false);
      }
    };
    reader.readAsText(file);
  };

  const handleSave = async () => {
    if (!rawContent.trim()) {
      onToast('error', 'Nothing to save', 'Paste your notes or list first.');
      return;
    }
    setSaving(true);
    try {
      const clean = rawContent.trim();
      await onSaveDump(
        title.trim() || 'Saved notes',
        clean,
        guessSourceType(clean),
        note.trim() || undefined
      );
      setTitle('');
      setRawContent('');
      setNote('');
      onToast('success', 'Saved to Data Bump', 'You can organize it into a sheet anytime.');
    } finally {
      setSaving(false);
    }
  };

  const formatWithOre = async (raw: string, name: string, instruction?: string, id?: string) => {
    if (id) setBusyId(id);
    else setFormattingNow(true);
    try {
      const res = await fetch('/api/spreadsheets/analyze-data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawData: raw,
          instruction,
          filename: name,
          currency: user.defaultCurrency || 'USD',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not format this data.');
      setOpenItem(null);
      onOpenWorkbook(data.workbook);
      onToast('success', 'All organized', `Opened ${data.workbook.title} in Sheet Editor.`);
    } catch (err: unknown) {
      onToast('error', 'Could not organize', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setBusyId(null);
      setFormattingNow(false);
    }
  };

  const handleFormatDraft = async () => {
    if (!rawContent.trim()) {
      onToast('error', 'Paste something first', 'Add your messy notes or list, then let ore organize it.');
      return;
    }
    const clean = rawContent.trim();
    const itemName = title.trim() || 'Saved notes';
    await onSaveDump(itemName, clean, guessSourceType(clean), note.trim() || undefined).catch(() => {});
    await formatWithOre(clean, itemName, note.trim() || undefined);
    setTitle('');
    setRawContent('');
    setNote('');
  };

  return (
    <div
      className="max-w-[820px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8"
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        Array.from(e.dataTransfer.files || []).forEach(handleFile);
      }}
    >
      {/* Simple, friendly header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-[28px] sm:text-[32px] font-semibold tracking-[-0.025em] leading-[1.2] text-[#252422] dark:text-[#F3F0EA]">
            Data Bump
          </h1>
          <p className="text-[14px] sm:text-[15px] font-normal text-[#66625D] dark:text-[#A9A096]">
            Drop messy notes, lists, or any file. Save it here and let ore turn it into a neat spreadsheet.
          </p>
        </div>

        <div>
          <input
            ref={fileRef}
            type="file"
            multiple
            accept=".csv,.tsv,.txt,.json"
            onChange={(e) => {
              Array.from(e.target.files || []).forEach(handleFile);
              e.target.value = '';
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="h-9 px-3.5 rounded-lg border border-[#E8E5DF] dark:border-[#33302B] bg-white dark:bg-[#22201D] text-[13px] font-medium text-[#252422] dark:text-[#F3F0EA] hover:bg-[#F2EDE6] dark:hover:bg-white/10 inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" strokeWidth={1.75} />
            Upload file
          </button>
        </div>
      </div>

      {/* Drop highlight */}
      {dragging && (
        <div className="rounded-xl border border-dashed border-[#C65D38] bg-[#F6ECE6] dark:bg-[#2C2824] py-8 text-center text-[14px] font-medium text-[#252422] dark:text-[#F3F0EA]">
          Let go to save your file to Data Bump
        </div>
      )}

      {/* Simple open paste & format box */}
      <div className="rounded-2xl border border-[#E8E5DF] dark:border-[#33302B] bg-white dark:bg-[#22201D] p-4 sm:p-5 space-y-3">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (optional, e.g. Shop expenses)"
          className="w-full bg-transparent text-[14px] font-medium text-[#252422] dark:text-[#F3F0EA] placeholder:text-[#8E8981] focus:outline-none pb-2 border-b border-[#F2EDE6] dark:border-[#2E2A26]"
        />
        <textarea
          rows={5}
          value={rawContent}
          onChange={(e) => setRawContent(e.target.value)}
          placeholder="Paste anything messy here — names, prices, bills, attendance, or rough notes..."
          className="w-full resize-y bg-transparent text-[14.5px] leading-[1.6] text-[#252422] dark:text-[#F3F0EA] placeholder:text-[#8E8981] focus:outline-none"
        />
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Any note for ore? (optional, e.g. 'Add totals at the bottom')"
          className="w-full bg-transparent text-[13px] text-[#5B544C] dark:text-[#BEB5AB] placeholder:text-[#9A9187] focus:outline-none pt-2 border-t border-[#F2EDE6] dark:border-[#2E2A26]"
        />

        <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            disabled={saving || formattingNow || !rawContent.trim()}
            onClick={() => void handleSave()}
            className="h-9 px-4 rounded-lg border border-[#E8E5DF] dark:border-[#33302B] text-[13px] font-medium text-[#252422] dark:text-[#F3F0EA] hover:bg-[#F2EDE6] dark:hover:bg-white/10 disabled:opacity-45 cursor-pointer transition-colors"
          >
            {saving ? 'Saving...' : 'Save for later'}
          </button>
          <button
            type="button"
            disabled={formattingNow || saving || !rawContent.trim()}
            onClick={() => void handleFormatDraft()}
            className="h-9 px-4 rounded-lg bg-[#302A27] dark:bg-[#F3F0EA] text-[#FAF9F6] dark:text-[#171614] text-[13px] font-medium inline-flex items-center gap-2 hover:opacity-90 disabled:opacity-45 cursor-pointer transition-opacity"
          >
            {formattingNow ? <OreLoader size={14} /> : <OreSymbol size={14} />}
            <span>{formattingNow ? 'Organizing...' : 'Format with ore'}</span>
          </button>
        </div>
      </div>

      {/* Saved notes list (clean, open, zero technical table clutter) */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-[#E8E5DF] dark:border-[#33302B]">
          <span className="text-[13px] font-medium text-[#66625D] dark:text-[#A9A096]">
            Saved notes {dataDumps.length > 0 ? `(${dataDumps.length})` : ''}
          </span>
          {dataDumps.length > 3 && (
            <div className="relative w-full sm:w-[220px]">
              <Search className="w-3.5 h-3.5 text-[#77746F] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search saved notes..."
                className="w-full h-8 pl-8 pr-3 rounded-lg bg-transparent border border-[#E8E5DF] dark:border-[#33302B] text-[12.5px] text-[#252422] dark:text-[#F3F0EA] placeholder:text-[#8E8981] focus:outline-none focus:border-[#302A27]"
              />
            </div>
          )}
        </div>

        {dataDumps.length === 0 ? (
          <p className="py-10 text-center text-[13.5px] text-[#77746F]">
            Nothing saved yet. Paste rough text above or upload a file to keep it safe here.
          </p>
        ) : filteredItems.length === 0 ? (
          <p className="py-10 text-center text-[13.5px] text-[#77746F]">
            No saved notes match your search.
          </p>
        ) : (
          <div className="divide-y divide-[#E8E5DF]/80 dark:divide-[#2C2824]">
            {filteredItems.map((item) => {
              const snippet = item.rawContent.replace(/\s+/g, ' ').trim().slice(0, 90);
              return (
                <div
                  key={item.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
                >
                  <button
                    type="button"
                    onClick={() => setOpenItem(item)}
                    className="flex items-start gap-3 min-w-0 text-left cursor-pointer flex-1"
                  >
                    <FileText
                      className="w-4 h-4 mt-0.5 text-[#9A9187] group-hover:text-[#C65D38] transition-colors shrink-0"
                      strokeWidth={1.75}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2.5">
                        <span className="text-[14px] font-medium text-[#252422] dark:text-[#F3F0EA] group-hover:text-[#C65D38] transition-colors truncate">
                          {item.title}
                        </span>
                        <span className="text-[12px] text-[#8E8981] shrink-0">
                          {formatShortDate(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-[12.5px] text-[#77746F] dark:text-[#9A9187] truncate mt-0.5">
                        {snippet}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-1.5 pl-7 sm:pl-0 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() =>
                        void formatWithOre(
                          item.rawContent,
                          item.title,
                          item.instruction,
                          item.id
                        )
                      }
                      className="h-8 px-3 rounded-lg bg-[#F2EDE6] dark:bg-[#2C2824] hover:bg-[#EAE3D8] dark:hover:bg-[#38332E] text-[12.5px] font-medium text-[#252422] dark:text-[#F3F0EA] inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {busyId === item.id ? <OreLoader size={12} /> : <OreSymbol size={12} />}
                      <span>{busyId === item.id ? 'Organizing...' : 'Format with ore'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteDump(item.id)}
                      aria-label={`Delete ${item.title}`}
                      className="w-8 h-8 rounded-lg flex items-center justify-center text-[#77746F] hover:text-[#A33B2E] hover:bg-[#F8ECEA] dark:hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Simple view drawer for saved text */}
      {openItem && (
        <div
          className="fixed inset-0 z-50 bg-[#252422]/25 flex justify-end"
          onClick={() => setOpenItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[520px] h-full bg-[#FAF9F6] dark:bg-[#171614] border-l border-[#E8E5DF] dark:border-[#33302B] flex flex-col"
          >
            <div className="px-5 py-4 border-b border-[#E8E5DF] dark:border-[#33302B] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-[16px] font-semibold text-[#252422] dark:text-[#F3F0EA] truncate">
                  {openItem.title}
                </h2>
                <p className="text-[12px] text-[#77746F]">
                  Saved {formatShortDate(openItem.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpenItem(null)}
                aria-label="Close"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#77746F] hover:bg-[#F2EDE6] dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-5 sc-scroll">
              {openItem.instruction && (
                <p className="mb-3 text-[13px] text-[#66625D] dark:text-[#B2ABA2]">
                  Note: {openItem.instruction}
                </p>
              )}
              <div className="text-[13.5px] leading-[1.65] text-[#252422] dark:text-[#EAE4DC] whitespace-pre-wrap break-words">
                {openItem.rawContent}
              </div>
            </div>

            <div className="px-5 py-4 border-t border-[#E8E5DF] dark:border-[#33302B] flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  const id = openItem.id;
                  setOpenItem(null);
                  void onDeleteDump(id);
                }}
                className="h-9 px-3.5 rounded-lg text-[13px] text-[#77746F] hover:text-[#A33B2E] cursor-pointer"
              >
                Delete
              </button>
              <button
                type="button"
                disabled={busyId === openItem.id}
                onClick={() =>
                  void formatWithOre(
                    openItem.rawContent,
                    openItem.title,
                    openItem.instruction,
                    openItem.id
                  )
                }
                className="h-9 px-4 rounded-lg bg-[#302A27] dark:bg-[#F3F0EA] text-[#FAF9F6] dark:text-[#171614] text-[13px] font-medium inline-flex items-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {busyId === openItem.id ? <OreLoader size={14} /> : <OreSymbol size={14} />}
                <span>{busyId === openItem.id ? 'Organizing...' : 'Format with ore'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
