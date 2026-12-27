import { AnimatePresence, motion } from 'framer-motion';
import { Cookie } from 'lucide-react';

interface CookieConsentBannerProps {
  visible: boolean;
  onAcceptAll: () => void;
  onEssentialOnly: () => void;
  onOpenPrivacy: () => void;
}

export function CookieConsentBanner({
  visible,
  onAcceptAll,
  onEssentialOnly,
  onOpenPrivacy,
}: CookieConsentBannerProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          role="region"
          aria-label="Cookie consent"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 20 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-5 sm:max-w-[420px] z-[90] rounded-2xl border border-[#E8E5DF] dark:border-[#33302B] bg-white/95 dark:bg-[#1E1C1A]/95 backdrop-blur-md p-4 shadow-[0_18px_44px_-18px_rgba(37,36,34,0.32)]"
        >
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-full bg-[#F2EDE6] dark:bg-white/10 text-[#C65D38] flex items-center justify-center shrink-0 mt-0.5">
              <Cookie className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="flex-1 min-w-0 space-y-2.5">
              <p className="text-[13px] leading-[1.5] text-[#252422] dark:text-[#F3F0EA]">
                SheetCraft uses essential storage to keep you signed in and optional local analytics to improve performance.{' '}
                <button
                  type="button"
                  onClick={onOpenPrivacy}
                  className="font-semibold text-[#C65D38] hover:underline cursor-pointer"
                >
                  Privacy Policy
                </button>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onAcceptAll}
                  className="h-8 px-4 rounded-full bg-[#302A27] dark:bg-[#F3F0EA] text-[#FAF9F6] dark:text-[#171614] text-[12px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Accept all
                </button>
                <button
                  type="button"
                  onClick={onEssentialOnly}
                  className="h-8 px-3.5 rounded-full border border-[#E8E5DF] dark:border-[#3A352F] text-[#5B544C] dark:text-[#C5BCB2] text-[12px] font-medium hover:bg-[#F2EDE6] dark:hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Essential only
                </button>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
