import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  return (
    <div
      className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const Icon = t.tone === 'success' ? CheckCircle2 : t.tone === 'error' ? AlertCircle : Info;
          const color =
            t.tone === 'success'
              ? 'text-[#24573E] dark:text-[#9AD1B4]'
              : t.tone === 'error'
              ? 'text-[#A33B2E] dark:text-[#E8A48C]'
              : 'text-[#C65D38] dark:text-[#D4724F]';
          return (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="pointer-events-auto rounded-xl border border-[var(--sc-border)] bg-[var(--sc-surface)] shadow-sm px-4 py-3 flex items-start gap-2.5"
            >
              <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${color}`} />
              <div className="flex-1 min-w-0 space-y-0.5">
                <div className="text-[13px] font-medium text-[var(--sc-text)]">{t.title}</div>
                {t.description && (
                  <div className="text-[12px] text-[var(--sc-text-subtle)]">
                    {t.description}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => onDismiss(t.id)}
                aria-label="Dismiss notification"
                className="text-[var(--sc-text-subtle)] hover:text-[var(--sc-text)] p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
