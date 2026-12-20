import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border-2 border-ink px-2.5 py-0.5 text-xs font-bold transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-sticky text-ink shadow-brutal-sm',
        navy: 'bg-ink text-white shadow-brutal-sm',
        success: 'bg-mint text-ink shadow-brutal-sm',
        warning: 'bg-sticky text-ink shadow-brutal-sm',
        destructive: 'bg-red-100 text-red-800 shadow-brutal-sm',
        outline: 'bg-cream-50 text-ink shadow-brutal-sm',
        cobalt: 'bg-cobalt text-white shadow-brutal-sm',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
