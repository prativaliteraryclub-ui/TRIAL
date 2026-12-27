import { FileSpreadsheet, RotateCcw, Trash2 } from 'lucide-react';
import type { TrashedProject } from '../types/sheetcraft';
import { formatShortDate } from '../lib/activity';

interface TrashPageProps {
  items: TrashedProject[];
  onRestore: (item: TrashedProject) => Promise<void>;
  onDeletePermanently: (id: string) => void;
  onEmptyTrash: () => void;
}

export function TrashPage({
  items,
  onRestore,
  onDeletePermanently,
  onEmptyTrash,
}: TrashPageProps) {
  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[#252422] dark:text-white">
            Trash
          </h1>
          <p className="text-[13px] text-[#77746F]">
            Recover or permanently delete files.
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onEmptyTrash}
            className="h-9 px-3.5 rounded-lg border border-red-200 dark:border-red-500/30 text-[12px] font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-500/10 cursor-pointer"
          >
            Empty trash
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E8E5DF] dark:border-[var(--sc-border)] py-16 text-center space-y-2">
          <Trash2 className="w-7 h-7 text-[#9E978D] mx-auto" />
          <p className="text-[14px] font-semibold text-[#252422] dark:text-white">
            Trash is empty
          </p>
          <p className="text-[12px] text-[#77746F]">
            Spreadsheets you delete from the dashboard appear here so you can restore them anytime.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] divide-y divide-[#F2EDE6] dark:divide-[var(--sc-border)] overflow-hidden">
          {items.map((item) => {
            const isCsv = item.filename.toLowerCase().endsWith('.csv');
            return (
              <div
                key={item.id}
                className="px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isCsv
                        ? 'bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#F2EDE6] dark:text-[#77746F]'
                        : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                    }`}
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[#252422] dark:text-white truncate">
                      {item.filename}
                    </p>
                    <p className="text-[11px] text-[#77746F] truncate">
                      Deleted {formatShortDate(item.deletedAt)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRestore(item)}
                    className="h-8 px-3.5 rounded-lg bg-[#F2EDE6] dark:bg-white/10 text-[#252422] dark:text-[#F3F0EA] hover:bg-[#EAE5DC] dark:bg-white/15 text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Restore
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeletePermanently(item.id)}
                    className="h-8 px-3.5 rounded-lg bg-red-50 dark:bg-red-500/10 hover:bg-red-100 dark:hover:bg-red-500/20 text-[12px] font-medium text-red-600 cursor-pointer"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
