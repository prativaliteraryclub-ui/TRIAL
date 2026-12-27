import { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Download,
  Trash2,
  Copy,
  Bookmark,
  FolderOpen,
  Plus,
  Pencil,
  Check,
  X,
  Upload,
  MoreVertical,
} from 'lucide-react';
import type { TrashedProject, UserProfile, WorkbookProject } from '../types/sheetcraft';
import { MiniGridPreview } from '../components/ui/MiniGridPreview';
import { exportWorkbookToXlsx } from '../lib/excelExport';
import { formatRelativeTime, formatStorageSize } from '../lib/activity';
import { useDebounce } from '../hooks/useDebounce';

interface ProjectsPageProps {
  user: UserProfile;
  projects: WorkbookProject[];
  trashItems?: TrashedProject[];
  onCreateBlank: () => void;
  onUploadImport?: () => void;
  onOpenProject: (p: WorkbookProject) => void;
  onDuplicate: (p: WorkbookProject) => Promise<void>;
  onToggleStar: (p: WorkbookProject) => Promise<void>;
  onRename: (p: WorkbookProject, newTitle: string) => Promise<void>;
  onDelete: (p: WorkbookProject) => Promise<void>;
  onOpenTrash?: () => void;
  onOpenShared?: () => void;
  onToast: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

type TabFilter = 'all' | 'recent' | 'shared' | 'starred' | 'trash';

export function ProjectsPage({
  user,
  projects,
  trashItems = [],
  onCreateBlank,
  onUploadImport,
  onOpenProject,
  onDuplicate,
  onToggleStar,
  onRename,
  onDelete,
  onOpenTrash,
  onOpenShared,
  onToast,
}: ProjectsPageProps) {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<TabFilter>('all');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search, 180);
  const PAGE_SIZE = 9;

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, tab]);

  const filtered = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (tab === 'starred' && !p.starred) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.filename.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (tab === 'recent') {
        return (b.lastOpenedAt || b.updatedAt).localeCompare(a.lastOpenedAt || a.updatedAt);
      }
      if (a.starred !== b.starred) return a.starred ? -1 : 1;
      return b.updatedAt.localeCompare(a.updatedAt);
    });
  }, [projects, debouncedSearch, tab]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedProjects = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleTabClick = (id: TabFilter) => {
    if (id === 'shared' && onOpenShared) {
      onOpenShared();
      return;
    }
    if (id === 'trash' && onOpenTrash) {
      onOpenTrash();
      return;
    }
    setTab(id);
  };

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-0.5">
          <h1 className="text-[24px] font-bold tracking-tight text-[#252422] dark:text-white">
            My Spreadsheets
          </h1>
          <p className="text-[13px] text-[#77746F] tabular-nums">
            Manage all your spreadsheets in one place.{' '}
            {user.plan === 'free'
              ? `(${projects.length} of 3 Free slots used)`
              : `(${projects.length} saved)`}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {onUploadImport && (
            <button
              type="button"
              onClick={onUploadImport}
              className="h-9 px-3.5 rounded-lg bg-[#302A27] dark:bg-[var(--sc-surface)] dark:border dark:border-[var(--sc-border)] text-white dark:text-white text-[12px] font-semibold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Upload
            </button>
          )}
          <button
            type="button"
            onClick={onCreateBlank}
            className="h-9 px-3.5 rounded-lg bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] text-[12px] font-semibold inline-flex items-center gap-1.5 hover:opacity-90 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New
          </button>
        </div>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-[#77746F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search your files..."
          className="w-full h-10 pl-10 pr-4 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] text-[13px] text-[#252422] dark:text-white placeholder:text-[#77746F] focus:outline-none focus:border-[#302A27] dark:focus:border-[#B77958]"
        />
      </div>

      {/* Filter pills matching showcase #2 */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: 'All' },
            { id: 'recent', label: 'Recent' },
            { id: 'shared', label: 'Shared' },
            { id: 'starred', label: 'Starred' },
            { id: 'trash', label: trashItems.length ? `Trash (${trashItems.length})` : 'Trash' },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTabClick(item.id)}
              className={`h-8 px-3.5 rounded-full text-[12px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--sc-primary)] text-[var(--sc-primary-ink)]'
                  : 'border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] text-[#66625D] dark:text-[var(--sc-text-muted)] hover:text-[#252422] dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Spreadsheet Thumbnail Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E8E5DF] dark:border-[var(--sc-border)] py-16 px-4 text-center space-y-3">
          <div className="space-y-1">
            <p className="text-[14px] font-semibold text-[#252422] dark:text-white">
              {projects.length === 0 ? 'No spreadsheets yet' : 'No matching spreadsheets'}
            </p>
            <p className="text-[12.5px] text-[#77746F]">
              {projects.length === 0
                ? 'Start a blank workbook or ask ore on the Dashboard to build one for you.'
                : 'Try adjusting your search or switching back to All spreadsheets.'}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            {search ? (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="h-9 px-3.5 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] text-[12px] font-medium text-[#252422] dark:text-white cursor-pointer"
              >
                Clear search
              </button>
            ) : null}
            <button
              type="button"
              onClick={onCreateBlank}
              className="h-9 px-3.5 rounded-lg bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New spreadsheet
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {pagedProjects.map((p) => {
            const byteSize = new Blob([JSON.stringify(p.sheets || [])]).size;
            const firstSheet = p.sheets?.[0];
            const isMenuOpen = openMenuId === p.id;
            return (
              <div
                key={p.id}
                onClick={() => onOpenProject(p)}
                className="group rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] hover:border-[#CFD2DC] transition-colors p-3 flex flex-col gap-3 cursor-pointer relative"
              >
                {/* Live Spreadsheet Thumbnail */}
                <div className="rounded-lg border border-[#F2EDE6] dark:border-[var(--sc-border)] overflow-hidden bg-[#FAF9F6] dark:bg-[var(--sc-bg)]">
                  {firstSheet ? (
                    <MiniGridPreview sheet={firstSheet} />
                  ) : (
                    <div className="h-[112px] flex items-center justify-center text-[12px] text-[#77746F]">
                      Empty Sheet
                    </div>
                  )}
                </div>

                {/* Title & metadata */}
                <div className="flex items-start justify-between gap-2 px-1" onClick={(e) => e.stopPropagation()}>
                  <div className="min-w-0 flex-1">
                    {renamingId === p.id ? (
                      <div className="flex items-center gap-1">
                        <input
                          autoFocus
                          type="text"
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && renameDraft.trim()) {
                              onRename(p, renameDraft.trim());
                              setRenamingId(null);
                            }
                          }}
                          className="flex-1 min-w-0 h-7 px-2 rounded-md border border-[#302A27] dark:border-[#B77958] bg-white dark:bg-[var(--sc-bg)] text-[12px]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (renameDraft.trim()) onRename(p, renameDraft.trim());
                            setRenamingId(null);
                          }}
                          className="p-1 text-emerald-600 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setRenamingId(null)}
                          className="p-1 text-[#77746F] cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <h3
                        onClick={() => onOpenProject(p)}
                        className="text-[13px] font-semibold text-[#252422] dark:text-white truncate cursor-pointer"
                      >
                        {p.title}
                      </h3>
                    )}
                    <p className="text-[11px] text-[#77746F] tabular-nums mt-0.5">
                      {formatRelativeTime(p.updatedAt)} • {formatStorageSize(byteSize)}
                    </p>
                  </div>

                  <div className="flex items-center gap-0.5 shrink-0 relative">
                    <button
                      type="button"
                      onClick={() => onToggleStar(p)}
                      aria-label={p.starred ? 'Unstar spreadsheet' : 'Star spreadsheet'}
                      className={`w-7 h-7 flex items-center justify-center rounded-md cursor-pointer ${
                        p.starred ? 'text-[#C65D38]' : 'text-[#9E978D] hover:text-[#252422] dark:hover:text-white'
                      }`}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${p.starred ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpenMenuId(isMenuOpen ? null : p.id)}
                      aria-label={`Actions for ${p.title}`}
                      className="w-7 h-7 flex items-center justify-center rounded-md text-[#77746F] hover:bg-[#F2EDE6] dark:hover:bg-white/10 cursor-pointer"
                    >
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>

                    {isMenuOpen && (
                      <div className="absolute right-0 bottom-8 w-40 rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] shadow-md p-1 z-30">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onOpenProject(p);
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-[#252422] dark:text-white hover:bg-[#F2EDE6] dark:hover:bg-white/10 cursor-pointer"
                        >
                          <FolderOpen className="w-3.5 h-3.5 text-[#77746F]" />
                          Open
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            setRenamingId(p.id);
                            setRenameDraft(p.title);
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-[#252422] dark:text-white hover:bg-[#F2EDE6] dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5 text-[#77746F]" />
                          Rename
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onDuplicate(p);
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-[#252422] dark:text-white hover:bg-[#F2EDE6] dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Copy className="w-3.5 h-3.5 text-[#77746F]" />
                          Duplicate
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            setOpenMenuId(null);
                            await exportWorkbookToXlsx(
                              {
                                title: p.title,
                                filename: p.filename,
                                category: p.category,
                                summary: p.summary,
                                sheets: p.sheets,
                              },
                              user.defaultCurrency || 'USD'
                            );
                            onToast('success', 'Excel exported', `Downloaded ${p.filename}`);
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-[#252422] dark:text-white hover:bg-[#F2EDE6] dark:hover:bg-white/10 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5 text-[#77746F]" />
                          Download .xlsx
                        </button>
                        <div className="my-1 border-t border-[#F2EDE6] dark:border-[var(--sc-border)]" />
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onDelete(p);
                          }}
                          className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Move to Trash
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E8E5DF] dark:border-[var(--sc-border)] text-[12.5px] text-[#77746F]">
          <span className="tabular-nums">
            Showing {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} of {filtered.length}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 px-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] text-[#252422] dark:text-white disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <span className="tabular-nums px-1">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-8 px-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] text-[#252422] dark:text-white disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
