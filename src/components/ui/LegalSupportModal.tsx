import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Copy, Check, Mail, ShieldCheck, HelpCircle } from 'lucide-react';

export const SUPPORT_EMAIL = 'prativaliteraryclub@gmail.com';

interface LegalSupportModalProps {
  open: boolean;
  tab: 'support' | 'privacy';
  onTabChange: (tab: 'support' | 'privacy') => void;
  onClose: () => void;
}

const FAQS = [
  {
    q: 'Are exported .xlsx files real Excel workbooks?',
    a: 'Yes. Every export is generated as a binary .xlsx file preserving live formulas (like =SUM and =IF), frozen header rows, borders, currency formatting, and column widths.',
  },
  {
    q: 'How does sharing by name or @username work?',
    a: 'Once you claim a unique @username (automatically suggested during sign-up), collaborators can search your name or handle on the Shared page to send workbooks directly.',
  },
  {
    q: 'How are Free and Premium plans handled?',
    a: 'Free includes up to 3 saved cloud projects in USD ($0/mo). Premium ($1.33/mo ≈ NPR 199, or $1.06/mo yearly) is managed directly in-app with no outside payment gateway redirects.',
  },
  {
    q: 'How do I delete my account and data?',
    a: 'Open Settings, scroll to Account Removal, and confirm by typing DELETE. Your profile, claimed @username, saved projects, and Data Bump items are permanently removed.',
  },
];

export function LegalSupportModal({ open, tab, onTabChange, onClose }: LegalSupportModalProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 "
          onClick={onClose}
          role="dialog"
          aria-modal="true"
          aria-label={tab === 'support' ? 'Support' : 'Privacy Policy'}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-2xl border border-[var(--sc-border)] bg-[var(--sc-surface)] shadow-sm overflow-hidden"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--sc-border)]">
              <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--sc-bg-subtle)] border border-[var(--sc-border)]">
                <button
                  type="button"
                  onClick={() => onTabChange('support')}
                  className={`h-8 px-4 sc-type-caption font-semibold rounded-full transition-colors cursor-pointer ${
                    tab === 'support'
                      ? 'bg-[var(--sc-surface)] text-[var(--sc-text)] shadow-sm'
                      : 'text-[var(--sc-text-muted)] hover:text-[var(--sc-text)]'
                  }`}
                >
                  Support
                </button>
                <button
                  type="button"
                  onClick={() => onTabChange('privacy')}
                  className={`h-8 px-4 sc-type-caption font-semibold rounded-full transition-colors cursor-pointer ${
                    tab === 'privacy'
                      ? 'bg-[var(--sc-surface)] text-[var(--sc-text)] shadow-sm'
                      : 'text-[var(--sc-text-muted)] hover:text-[var(--sc-text)]'
                  }`}
                >
                  Privacy Policy
                </button>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 max-h-[70vh] overflow-y-auto sc-scroll space-y-6">
              {tab === 'support' ? (
                <>
                  <div className="rounded-xl border border-[var(--sc-border)] bg-[var(--sc-bg-subtle)] p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4 min-w-0">
                      <div className="w-10 h-10 rounded-lg bg-[#F2EDE6] dark:bg-white/10 text-[#C65D38] flex items-center justify-center shrink-0">
                        <Mail className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="sc-type-caption text-[var(--sc-text-muted)]">Direct Support Email</div>
                        <div className="sc-type-body font-semibold text-[var(--sc-text)] truncate">{SUPPORT_EMAIL}</div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopy}
                      className="inline-flex items-center gap-2 h-8 px-4 rounded-lg border border-[var(--sc-border)] bg-[var(--sc-surface)] sc-type-caption font-semibold text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] shrink-0 cursor-pointer"
                    >
                      {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-2 sc-type-caption font-semibold text-[var(--sc-text-muted)]">
                      <HelpCircle className="w-4 h-4" />
                      Frequently Asked Questions
                    </div>
                    <div className="space-y-2">
                      {FAQS.map((item) => (
                        <div key={item.q} className="rounded-xl border border-[var(--sc-border)] p-4 space-y-1">
                          <h4 className="sc-type-body font-semibold text-[var(--sc-text)]">{item.q}</h4>
                          <p className="sc-type-caption text-[var(--sc-text-muted)]">{item.a}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              ) : (
                <div className="space-y-4 sc-type-body text-[var(--sc-text-muted)]">
                  <div className="flex items-center gap-2 text-[var(--sc-text)] font-semibold">
                    <ShieldCheck className="w-4 h-4 text-[#C65D38]" />
                    Plain-English Privacy &amp; Cookie Policy
                  </div>
                  <p>
                    SheetCraft stores your profile, saved workbooks, and Data Bump notes strictly inside your private workspace, accessible only to your signed-in account.
                  </p>
                  <p>
                    Your unique <span className="font-semibold text-[var(--sc-text)]">@username</span> and display name are indexed only so collaborators can share spreadsheets with you. Your email address, phone number, and private workbooks are never exposed publicly.
                  </p>
                  <p>
                    We use essential local storage to keep your theme and session working. Optional local analytics run only if you click Accept all on the cookie notice, and we never sell your data or inject third-party ad trackers.
                  </p>
                  <p>
                    You may permanently delete your account, profile, claimed handle, projects, and Data Bump items anytime inside Settings. For privacy or query questions, reach <span className="font-semibold text-[var(--sc-text)]">sheetcraft@gmail.com</span> or <span className="font-semibold text-[var(--sc-text)]">{SUPPORT_EMAIL}</span>.
                  </p>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
