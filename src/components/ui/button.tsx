import { forwardRef, useRef, type ButtonHTMLAttributes, type MouseEvent } from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/format';

export const buttonVariants = cva(
  'relative inline-flex items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full font-semibold transition-[transform,background-color,box-shadow,color,opacity] duration-300 ease-[var(--ease-out-expo)] select-none active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-ocean text-white shadow-soft hover:bg-ocean-deep hover:shadow-lift',
        accent: 'bg-sunset text-navy shadow-soft hover:brightness-105 hover:shadow-lift',
        secondary: 'bg-ocean-deep/5 text-ocean-deep hover:bg-ocean-deep/10',
        outline: 'border border-ocean-deep/15 bg-white text-ocean-deep hover:border-ocean/40 hover:bg-aqua/10',
        ghost: 'text-ocean-deep hover:bg-ocean-deep/5',
        glass: 'glass text-white hover:bg-white/20',
        danger: 'bg-red-600 text-white hover:bg-red-700',
        success: 'bg-emerald-600 text-white hover:bg-emerald-700',
        link: 'rounded-none px-0 text-ocean underline-offset-4 hover:underline',
      },
      size: {
        sm: 'h-9 px-4 text-sm',
        md: 'h-11 px-5 text-sm',
        lg: 'h-13 px-7 text-base',
        icon: 'size-10',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
  ripple?: boolean;
}

/** Button với hiệu ứng ripple (chỉ dùng transform/opacity). */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild, loading, ripple = true, children, onClick, disabled, ...props }, ref) => {
    const hostRef = useRef<HTMLSpanElement>(null);
    const Comp = asChild ? Slot : 'button';

    const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
      if (ripple && hostRef.current && !asChild) {
        const rect = e.currentTarget.getBoundingClientRect();
        const d = Math.max(rect.width, rect.height) * 2;
        const span = document.createElement('span');
        span.style.cssText = `position:absolute;left:${e.clientX - rect.left - d / 2}px;top:${e.clientY - rect.top - d / 2}px;width:${d}px;height:${d}px;border-radius:9999px;background:currentColor;opacity:.18;transform:scale(0);pointer-events:none;transition:transform .6s var(--ease-out-expo),opacity .6s ease`;
        hostRef.current.appendChild(span);
        requestAnimationFrame(() => {
          span.style.transform = 'scale(1)';
          span.style.opacity = '0';
        });
        setTimeout(() => span.remove(), 650);
      }
      onClick?.(e);
    };

    if (asChild) {
      return (
        <Comp ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props}>
          {children}
        </Comp>
      );
    }
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        onClick={handleClick}
        disabled={disabled || loading}
        aria-busy={loading || undefined}
        {...props}
      >
        <span ref={hostRef} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]" />
        {loading && <Loader2 className="animate-spin" />}
        {children}
      </button>
    );
  },
);
Button.displayName = 'Button';
