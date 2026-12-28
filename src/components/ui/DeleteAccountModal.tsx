import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, X } from 'lucide-react';

interface DeleteAccountModalProps {
  open: boolean;
  email: string;
  loading: boolean;
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

export function DeleteAccountModal({
  open,
  email,
  loading,
  error,
  onConfirm,
  onClose,
}: DeleteAccountModalProps) {
  const [typed, setTyped] = useState('');
  const confirmed = typed.trim() === 'DELETE';

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-[2px]"
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label="Delete account confirmation"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] p-5 sm:p-8 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-600 dark:text-red-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="sc-type-body font-bold text-[var(--sc-text)]">Delete Account</h3>
                  <p className="sc-type-caption text-[var(--sc-text-muted)]">{email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--sc-text-muted)] hover:bg-[var(--sc-bg-subtle)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="sc-type-body text-[var(--sc-text-muted)] mb-6">
              This permanently removes your SheetCraft profile, claimed @username, saved workbooks, and Data Bump items from cloud storage. This action cannot be undone.
            </p>

            <div className="space-y-1">
              <label htmlFor="delete-account-confirm" className="block sc-type-caption font-semibold text-[var(--sc-text)]">
                Type <span className="font-mono text-red-600 dark:text-red-400">DELETE</span> to confirm
              </label>
              <input
                id="delete-account-confirm"
                name="deleteAccountConfirm"
                type="text"
                value={typed}
                onChange={(e) => setTyped(e.target.value)}
                placeholder="DELETE"
                autoComplete="off"
                className="w-full h-10 px-4 rounded-xl border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] sc-type-body text-[var(--sc-text)] font-sans focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500"
              />
            </div>

            {error && (
              <p className="sc-type-caption text-red-600 dark:text-red-400 mt-2">{error}</p>
            )}

            <div className="flex items-center justify-end gap-2 mt-6">
              <button
                type="button"
                onClick={onClose}
                className="h-10 px-4 rounded-full border border-[var(--sc-border)] sc-type-body font-medium text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!confirmed || loading}
                onClick={onConfirm}
                className="h-10 px-6 rounded-full bg-red-600 text-white sc-type-body font-semibold hover:bg-red-700 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer"
              >
                {loading ? 'Deleting...' : 'Delete permanently'}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
