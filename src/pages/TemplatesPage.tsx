import { useMemo, useState } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import { STARTER_TEMPLATES, TEMPLATE_CATEGORIES } from '../data/templates';
import { MiniGridPreview } from '../components/ui/MiniGridPreview';
import { useDebounce } from '../hooks/useDebounce';
import type { StarterTemplate } from '../types/sheetcraft';

export function TemplatesPage({ onUseTemplate }: { onUseTemplate: (tpl: StarterTemplate) => void }) {
  const [category, setCategory] = useState<string>('All');
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 180);

  const filtered = useMemo(() => {
    const q = debouncedQuery.trim().toLowerCase();
    return STARTER_TEMPLATES.filter((t) => {
      const catOk = category === 'All' || t.category === category;
      const qOk =
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [category, debouncedQuery]);

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-0.5">
          <h1 className="text-[24px] font-bold tracking-tight text-[#252422] dark:text-white">
            Templates
          </h1>
          <p className="text-[13px] text-[#77746F]">
            Start with a ready-made spreadsheet template with live Excel formulas built in.
          </p>
        </div>

        <div className="relative w-full sm:w-[240px]">
          <Search className="w-3.5 h-3.5 text-[#77746F] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search templates..."
            className="w-full h-9 pl-8 pr-3 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] text-[12px] text-[#252422] dark:text-white focus:outline-none focus:border-[#302A27] dark:focus:border-[#B77958]"
          />
        </div>
      </div>

      {/* Clean segmented category filter */}
      <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#F2EDE6] dark:bg-[#23211E] overflow-x-auto max-w-full">
        {['All', ...TEMPLATE_CATEGORIES].map((cat) => {
          const shortLabel =
            cat === 'Human Resources'
              ? 'HR'
              : cat === 'Personal Productivity'
                ? 'Personal'
                : cat;
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`h-8 px-3 rounded-md text-[12px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'bg-white dark:bg-[#33302B] text-[#252422] dark:text-white shadow-sm'
                  : 'text-[#66625D] dark:text-[var(--sc-text-muted)] hover:text-[#252422] dark:hover:text-white'
              }`}
            >
              {shortLabel}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E8E5DF] dark:border-[var(--sc-border)] py-14 px-4 text-center space-y-3">
          <p className="text-[14px] font-semibold text-[#252422] dark:text-white">
            No matching templates
          </p>
          <p className="text-[12.5px] text-[#77746F]">
            Try a different keyword or switch back to All categories.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setCategory('All');
            }}
            className="h-9 px-3.5 rounded-lg border border-[#E8E5DF] dark:border-[var(--sc-border)] text-[12px] font-medium text-[#252422] dark:text-white cursor-pointer"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((tpl) => (
            <div
              key={tpl.id}
              className="rounded-xl border border-[#E8E5DF] dark:border-[var(--sc-border)] bg-white dark:bg-[var(--sc-surface)] p-4 flex flex-col gap-3"
            >
              <div className="rounded-lg border border-[#F2EDE6] dark:border-[var(--sc-border)] overflow-hidden bg-[#FAF9F6] dark:bg-[var(--sc-bg)]">
                <MiniGridPreview sheet={tpl.workbook.sheets[0]} />
              </div>
              <div className="space-y-1 flex-1 px-0.5">
                <div className="text-[11px] font-medium text-[#C65D38]">{tpl.category}</div>
                <h3 className="text-[14px] font-semibold text-[#252422] dark:text-white">{tpl.title}</h3>
                <p className="text-[12px] text-[#77746F] leading-relaxed">{tpl.description}</p>
              </div>
              <button
                type="button"
                onClick={() => onUseTemplate(tpl)}
                className="h-9 rounded-lg bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] text-[12px] font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 cursor-pointer"
              >
                Use template
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
