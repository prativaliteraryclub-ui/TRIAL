import { ArrowLeft, Home, SearchX } from 'lucide-react';
import { SheetCraftLogo } from '../components/ui/Logo';

interface NotFoundPageProps {
  onGoHome: () => void;
  onGoWorkspace?: () => void;
}

export function NotFoundPage({ onGoHome, onGoWorkspace }: NotFoundPageProps) {
  return (
    <main className="min-h-[100dvh] bg-[#FAF9F6] dark:bg-[#171614] text-[#252422] dark:text-[#F3F0EA] flex flex-col items-center justify-center px-5 py-16">
      <div className="w-full max-w-[480px] text-center space-y-6">
        <div className="inline-flex items-center gap-2.5">
          <SheetCraftLogo size={26} className="text-[#252422] dark:text-[#F3F0EA]" />
          <span className="text-[18px] font-bold tracking-[-0.025em]">SheetCraft</span>
        </div>

        <div className="w-16 h-16 rounded-2xl bg-[#F2EDE6] dark:bg-[#25221F] border border-[#E8E5DF] dark:border-[#33302B] text-[#C65D38] mx-auto flex items-center justify-center">
          <SearchX className="w-7 h-7" aria-hidden="true" />
        </div>

        <div className="space-y-2">
          <p className="text-[13px] font-mono font-medium text-[#C65D38] tracking-wide">
            ERROR 404
          </p>
          <h1 className="text-[30px] sm:text-[34px] font-bold tracking-[-0.03em] leading-[1.15]">
            This cell doesn&apos;t exist.
          </h1>
          <p className="text-[15px] text-[#77746F] dark:text-[#A9A096] leading-[1.6]">
            The page you&apos;re looking for may have moved, been renamed, or never existed.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onGoHome}
            className="inline-flex items-center gap-2 h-11 px-5 rounded-full bg-[#302A27] dark:bg-[#F3F0EA] text-[#FAF9F6] dark:text-[#171614] text-[14px] font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Back to Home
          </button>
          {onGoWorkspace && (
            <button
              type="button"
              onClick={onGoWorkspace}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-full border border-[#E8E5DF] dark:border-[#33302B] bg-white dark:bg-[#22201D] text-[14px] font-medium hover:bg-[#F2EDE6] dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              Open Workspace
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
