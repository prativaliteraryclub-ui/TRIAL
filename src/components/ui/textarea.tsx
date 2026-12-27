import * as React from 'react';
import { cn } from '@/src/lib/utils';

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(
          'flex min-h-[80px] w-full rounded-lg border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] px-4 py-2 text-base text-[var(--sc-text)] placeholder:text-[var(--sc-text-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sc-accent)]/30 disabled:cursor-not-allowed disabled:opacity-50 font-sans',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Textarea.displayName = 'Textarea';

export { Textarea };
