import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/src/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-[13.5px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sc-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--sc-bg)] disabled:pointer-events-none disabled:opacity-50 cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--sc-primary)] text-[var(--sc-primary-ink)] hover:bg-[var(--sc-primary-hover)]',
        ore: 'bg-[var(--sc-accent)] text-white hover:bg-[var(--sc-accent-hover)]',
        destructive:
          'bg-[#A33B2E] text-white hover:bg-[#8E3226]',
        outline:
          'border border-[var(--sc-border)] bg-[var(--sc-surface)] text-[var(--sc-text)] hover:bg-[var(--sc-bg-subtle)] hover:border-[var(--sc-border-strong)]',
        secondary:
          'bg-[var(--sc-surface-muted)] text-[var(--sc-text)] hover:bg-[var(--sc-border)]',
        ghost:
          'bg-transparent text-[var(--sc-text-muted)] hover:text-[var(--sc-text)] hover:bg-[var(--sc-surface-muted)]',
        link: 'text-[var(--sc-text)] underline underline-offset-4 hover:text-[var(--sc-accent)]',
      },
      size: {
        default: 'h-9 px-4',
        sm: 'h-8 px-3 text-[12.5px]',
        lg: 'h-11 px-6 text-[14.5px]',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
