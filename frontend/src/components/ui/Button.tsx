import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl border-2 border-ink text-sm font-bold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt disabled:pointer-events-none disabled:opacity-50 hover:-translate-y-[1px] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none',
  {
    variants: {
      variant: {
        default: 'bg-cobalt text-white shadow-brutal-sm hover:bg-cobalt-hover',
        navy: 'bg-ink text-white shadow-brutal-sm hover:bg-navy-800',
        sticky: 'bg-sticky text-ink shadow-brutal-sm hover:bg-sticky-hover',
        outline: 'bg-cream-50 text-ink shadow-brutal-sm hover:bg-cream-100',
        ghost: 'border-transparent text-ink hover:bg-cream-200/70',
        destructive: 'bg-red-600 text-white shadow-brutal-sm hover:bg-red-700',
        accent: 'bg-mint text-ink shadow-brutal-sm hover:opacity-95',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-12 rounded-xl px-6 text-base',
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
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
);
Button.displayName = 'Button';
