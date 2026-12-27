import { Clock, Download, FolderOpen } from 'lucide-react';
import type { UserProfile, WorkbookProject } from '../types/sheetcraft';
import { exportWorkbookToXlsx } from '../lib/excelExport';

interface RecentFilesPageProps {
  user: UserProfile;
  projects: WorkbookProject[];
  onOpenProject: (p: WorkbookProject) => void;
  onToast: (tone: 'success' | 'error' | 'info', title: string, description?: string) => void;
}

export function RecentFilesPage({ user, projects, onOpenProject, onToast }: RecentFilesPageProps) {
  const sorted = [...projects].sort((a, b) =>
    (b.lastOpenedAt || b.updatedAt).localeCompare(a.lastOpenedAt || a.updatedAt)
  );

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      <div className="space-y-0.5">
        <h1 className="text-[24px] font-bold tracking-tight text-[#252422] dark:text-white">
          Version History
        </h1>
        <p className="text-[13px] text-[#77746F]">
          View and reopen your recently updated spreadsheet versions.
        </p>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E8E5DF] dark:border-[var(--sc-border)] py-16 text-center space-y-2">
          <Clock className="w-7 h-7 text-[#9E978D] mx-auto" />
          <p className="text-[14px] font-semibold text-[#252422] dark:text-white">No saved versions yet</p>
          <p className="text-[12px] text-[#77746F]">
            Saved and recently opened spreadsheets will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] divide-y divide-[#F2EDE6] dark:divide-[var(--sc-border)] overflow-hidden">
          {sorted.map((p) => (
            <div
              key={p.id}
              className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#FAF9F6] dark:hover:bg-white/[0.03] transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <span className="w-8 h-8 rounded-full bg-[#F2EDE6] dark:bg-white/10 text-[#66625D] dark:text-white/80 flex items-center justify-center shrink-0 mt-0.5">
                  <Clock className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#252422] dark:text-white truncate">
                    {new Date(p.lastOpenedAt || p.updatedAt).toLocaleString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </div>
                  <div className="text-[12px] text-[#77746F] truncate">
                    {p.title} — {p.sheetCount} tabs, {p.rowCount} rows
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await exportWorkbookToXlsx(
                      { title: p.title, filename: p.filename, category: p.category, summary: p.summary, sheets: p.sheets },
                      user.defaultCurrency || 'USD'
                    );
                    onToast('success', 'Excel exported', `Downloaded ${p.filename}`);
                  }}
                  className="h-8 px-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] text-[12px] font-medium text-[#252422] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  .xlsx
                </button>
                <button
                  type="button"
                  onClick={() => onOpenProject(p)}
                  className="h-8 px-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] hover:bg-[#FAF9F6] dark:hover:bg-white/5 text-[12px] font-medium text-[#252422] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  Restore This Version
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
