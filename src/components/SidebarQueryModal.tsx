import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, ExternalLink, Mail, Send, X } from 'lucide-react';

export const QUERY_EMAIL = 'sheetcraft@gmail.com';

interface SidebarQueryModalProps {
  open: boolean;
  defaultName?: string;
  defaultEmail?: string;
  onClose: () => void;
}

export function SidebarQueryModal({
  open,
  defaultName = '',
  defaultEmail = '',
  onClose,
}: SidebarQueryModalProps) {
  const [name, setName] = useState(defaultName);
  const [email, setEmail] = useState(defaultEmail);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<{
    referenceId: string;
    delivered: boolean;
    mailtoUrl: string;
  } | null>(null);

  const resetAndClose = () => {
    setError(null);
    onClose();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !email.trim() || !subject.trim() || message.trim().length < 8) {
      setError('Please fill in all fields (message must be at least 8 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/support-query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        referenceId?: string;
        delivered?: boolean;
        mailtoUrl?: string;
      };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || 'Could not send your query right now.');
      }

      setSubmitted({
        referenceId: data.referenceId || 'SC',
        delivered: Boolean(data.delivered),
        mailtoUrl:
          data.mailtoUrl ||
          `mailto:${QUERY_EMAIL}?subject=${encodeURIComponent(subject.trim())}&body=${encodeURIComponent(message.trim())}`,
      });
      setSubject('');
      setMessage('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-[70] bg-[#171614]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={resetAndClose}
          role="dialog"
          aria-modal="true"
          aria-labelledby="sidebar-query-title"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[460px] rounded-2xl border border-[#E8E5DF] dark:border-[#33302B] bg-[#FAF9F6] dark:bg-[#1E1C1A] text-[#252422] dark:text-[#F3F0EA] shadow-xl overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#E8E5DF] dark:border-[#33302B] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#F2EDE6] dark:bg-white/10 text-[#C65D38] flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <h2 id="sidebar-query-title" className="text-[14.5px] font-semibold">
                    Send a query
                  </h2>
                  <p className="text-[11.5px] text-[#77746F] truncate">To {QUERY_EMAIL}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={resetAndClose}
                aria-label="Close query form"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#77746F] hover:bg-[#EFEBE3] dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {submitted ? (
              <div className="p-6 text-center space-y-4">
                <div className="w-11 h-11 rounded-full bg-[#EDF5F0] dark:bg-[#1D2B24] text-[#24573E] dark:text-[#6EE7B7] mx-auto flex items-center justify-center">
                  <Check className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-[15px] font-semibold">Query saved (#{submitted.referenceId})</h3>
                  <p className="text-[13px] text-[#77746F] leading-[1.5]">
                    {submitted.delivered
                      ? `Your message has been delivered to ${QUERY_EMAIL}.`
                      : `Your query is logged for ${QUERY_EMAIL}. You can also open your email app below to send a direct copy.`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <a
                    href={submitted.mailtoUrl}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#C65D38] text-white text-[12.5px] font-semibold hover:bg-[#B2512F] transition-colors"
                  >
                    Open in email app
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(null);
                      resetAndClose();
                    }}
                    className="h-9 px-4 rounded-full border border-[#E8E5DF] dark:border-[#33302B] text-[12.5px] font-medium hover:bg-[#EFEBE3] dark:hover:bg-white/10 cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-5 space-y-3.5" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="query-name"
                      className="block text-[12px] font-medium text-[#5B544C] dark:text-[#C5BCB2] mb-1"
                    >
                      Your name
                    </label>
                    <input
                      id="query-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Sharma"
                      className="w-full h-9 px-3 rounded-lg border border-[#E8E5DF] dark:border-[#33302B] bg-white dark:bg-[#25221F] text-[13px] focus:outline-none focus:border-[#C65D38]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="query-email"
                      className="block text-[12px] font-medium text-[#5B544C] dark:text-[#C5BCB2] mb-1"
                    >
                      Your email
                    </label>
                    <input
                      id="query-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full h-9 px-3 rounded-lg border border-[#E8E5DF] dark:border-[#33302B] bg-white dark:bg-[#25221F] text-[13px] focus:outline-none focus:border-[#C65D38]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="query-subject"
                    className="block text-[12px] font-medium text-[#5B544C] dark:text-[#C5BCB2] mb-1"
                  >
                    Subject
                  </label>
                  <input
                    id="query-subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Question about formulas, exports, or billing"
                    className="w-full h-9 px-3 rounded-lg border border-[#E8E5DF] dark:border-[#33302B] bg-white dark:bg-[#25221F] text-[13px] focus:outline-none focus:border-[#C65D38]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="query-message"
                    className="block text-[12px] font-medium text-[#5B544C] dark:text-[#C5BCB2] mb-1"
                  >
                    Message
                  </label>
                  <textarea
                    id="query-message"
                    rows={4}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us what you need help with..."
                    className="w-full resize-none px-3 py-2 rounded-lg border border-[#E8E5DF] dark:border-[#33302B] bg-white dark:bg-[#25221F] text-[13px] focus:outline-none focus:border-[#C65D38]"
                  />
                </div>

                {error && (
                  <p role="alert" className="text-[12px] text-[#A33B2E] dark:text-[#FCA5A5]">
                    {error}
                  </p>
                )}

                <div className="flex items-center justify-between gap-2 pt-1">
                  <a
                    href={`mailto:${QUERY_EMAIL}`}
                    className="text-[12px] text-[#77746F] hover:text-[#C65D38] transition-colors"
                  >
                    Email directly
                  </a>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-1.5 h-9 px-4 rounded-full bg-[#302A27] dark:bg-[#F3F0EA] text-[#FAF9F6] dark:text-[#171614] text-[12.5px] font-semibold hover:opacity-90 disabled:opacity-50 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submitting ? 'Sending...' : 'Send query'}
                  </button>
                </div>
              </form>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
