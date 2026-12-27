import * as React from 'react';
import { cn } from '@/src/lib/utils';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-10 w-full rounded-lg border border-[var(--sc-border-strong)] bg-[var(--sc-bg)] px-4 py-2 text-base text-[var(--sc-text)] placeholder:text-[var(--sc-text-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sc-accent)]/30 focus-visible:border-[var(--sc-accent)] disabled:cursor-not-allowed disabled:opacity-50 font-sans',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };
