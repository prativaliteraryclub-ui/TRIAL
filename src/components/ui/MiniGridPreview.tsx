import type { Worksheet } from '../../types/sheetcraft';

export function MiniGridPreview({ sheet }: { sheet?: Worksheet }) {
  const cols = sheet?.columns.slice(0, 4) ?? [
    { key: 'a', header: 'Item', width: 16, format: 'text' },
    { key: 'b', header: 'Plan', width: 12, format: 'currency' },
    { key: 'c', header: 'Actual', width: 12, format: 'currency' },
    { key: 'd', header: 'Diff', width: 12, format: 'currency' },
  ];
  const rows = sheet?.rows.slice(0, 4) ?? [
    ['Item 1', '1200', '1140', '=B2-C2'],
    ['Item 2', '640', '590', '=B3-C3'],
    ['Item 3', '380', '395', '=B4-C4'],
    ['Total', '=SUM', '=SUM', '=SUM'],
  ];

  return (
    <div className="w-full rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg)] overflow-hidden sc-type-caption select-none">
      <div className="grid grid-cols-4 bg-[var(--sc-bg-subtle)] border-b border-[var(--sc-border)]">
        {cols.map((c, i) => (
          <div
            key={c.key || i}
            className="px-2 py-1 font-semibold text-[var(--sc-text)] truncate border-r last:border-r-0 border-[var(--sc-border)]"
          >
            {c.header}
          </div>
        ))}
      </div>
      {rows.map((r, rIdx) => (
        <div
          key={rIdx}
          className={`grid grid-cols-4 border-b last:border-b-0 border-[var(--sc-border)] ${
            rIdx === rows.length - 1 ? 'bg-[#302A27]/[0.06] font-medium' : ''
          }`}
        >
          {cols.map((_, cIdx) => {
            const val = String(r[cIdx] ?? '');
            const isFormula = val.startsWith('=');
            return (
              <div
                key={cIdx}
                className={`px-2 py-1 truncate border-r last:border-r-0 border-[var(--sc-border)] tabular-nums ${
                  isFormula
                    ? 'font-mono text-[#C65D38] dark:text-[#D4724F]'
                    : 'text-[var(--sc-text-muted)]'
                }`}
              >
                {val || '—'}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
