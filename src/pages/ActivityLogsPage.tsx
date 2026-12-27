import { useMemo, useState } from 'react';
import {
  Activity,
  Download,
  FileSpreadsheet,
  RefreshCw,
  Search,
  Share2,
  Sigma,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ActivityActionType, ActivityLogEntry } from '../types/sheetcraft';
import { OreSymbol } from '../components/ui/OreLogo';
import { formatRelativeTime } from '../lib/activity';

interface ActivityLogsPageProps {
  logs: ActivityLogEntry[];
  onClearLogs: () => void;
}

function getStyle(type: ActivityLogEntry['type']) {
  switch (type) {
    case 'ai_generated':
      return { Icon: null, isOre: true, bg: 'bg-[#FAF8F4] dark:bg-[#292725] border border-[#E5DDD2] dark:border-[#3F3A36]' };
    case 'file_imported':
      return { Icon: Upload, isOre: false, bg: 'bg-[#F2EDE6] dark:bg-white/10 text-[#252422] dark:text-white' };
    case 'formula_generated':
      return { Icon: Sigma, isOre: false, bg: 'bg-[#F2EDE6] dark:bg-white/10 text-[#C65D38]' };
    case 'data_cleaned':
      return { Icon: RefreshCw, isOre: false, bg: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400' };
    case 'exported':
      return { Icon: Download, isOre: false, bg: 'bg-[#F2EDE6] dark:bg-white/10 text-[#252422] dark:text-white' };
    case 'shared':
      return { Icon: Share2, isOre: false, bg: 'bg-[#F2EDE6] dark:bg-white/10 text-[#252422] dark:text-white' };
    case 'deleted':
      return { Icon: Trash2, isOre: false, bg: 'bg-red-500/10 text-red-600' };
    default:
      return { Icon: FileSpreadsheet, isOre: false, bg: 'bg-[#F2EDE6] dark:bg-white/10 text-[#66625D] dark:text-white/80' };
  }
}

export function ActivityLogsPage({ logs, onClearLogs }: ActivityLogsPageProps) {
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | ActivityActionType>('all');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return logs.filter((l) => {
      if (filterType !== 'all' && l.type !== filterType) return false;
      if (!q) return true;
      return (
        l.title.toLowerCase().includes(q) ||
        l.detail.toLowerCase().includes(q) ||
        (l.targetName || '').toLowerCase().includes(q)
      );
    });
  }, [logs, query, filterType]);

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[#252422] dark:text-white">
            Activity Logs
          </h1>
          <p className="text-[13px] text-[#77746F]">
            Track your workspace activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#77746F] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search logs..."
              className="h-9 pl-8 pr-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] text-[12px] text-[#252422] dark:text-white focus:outline-none focus:border-[#302A27] dark:focus:border-[#B77958]"
            />
          </div>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as 'all' | ActivityActionType)}
            aria-label="Filter activities"
            className="h-9 px-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-bg)] text-[12px] text-[#252422] dark:text-white focus:outline-none focus:border-[#302A27] dark:focus:border-[#B77958] cursor-pointer"
          >
            <option value="all">All Activities</option>
            <option value="ai_generated">AI Generated</option>
            <option value="file_imported">Imported</option>
            <option value="formula_generated">Formulas</option>
            <option value="data_cleaned">Data Cleaned</option>
            <option value="exported">Exported</option>
            <option value="shared">Shared</option>
          </select>
          {logs.length > 0 && (
            <button
              type="button"
              onClick={onClearLogs}
              className="h-9 px-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] text-[12px] font-medium text-[#77746F] hover:text-red-600 cursor-pointer"
            >
              Clear history
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E8E5DF] dark:border-[var(--sc-border)] py-16 text-center space-y-2">
          <Activity className="w-7 h-7 text-[#9E978D] mx-auto" />
          <p className="text-[14px] font-semibold text-[#252422] dark:text-white">
            No recorded activity
          </p>
          <p className="text-[12px] text-[#77746F]">
            Actions like generating spreadsheets, importing files, applying formulas, and exporting will appear here.
          </p>
        </div>
      ) : (
        <div className="rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] divide-y divide-[#F2EDE6] dark:divide-[var(--sc-border)] overflow-hidden">
          {filtered.map((item) => {
            const { Icon, isOre, bg } = getStyle(item.type);
            return (
              <div key={item.id} className="px-4 py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <span className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${bg}`}>
                    {isOre ? <OreSymbol size={16} /> : Icon ? <Icon className="w-4 h-4" /> : null}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[#252422] dark:text-white truncate">
                      {item.title}
                      {item.targetName ? (
                        <span className="font-normal text-[#77746F]"> — {item.targetName}</span>
                      ) : null}
                    </p>
                    <p className="text-[11px] text-[#77746F] truncate">{item.detail}</p>
                  </div>
                </div>
                <span className="text-[11px] text-[#77746F] tabular-nums shrink-0">
                  {formatRelativeTime(item.timestamp)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
