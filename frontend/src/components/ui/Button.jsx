import { forwardRef } from 'react';
import { cn } from '../../lib/utils';

const variants = {
  primary: 'bg-gradient-to-r from-accent-teal to-teal-600 text-white shadow-glow-teal hover:shadow-glow-teal-lg hover:scale-[1.02] btn-shine',
  secondary: 'bg-dark-800/60 text-dark-200 border border-white/[0.06] hover:border-accent-teal/30 hover:shadow-glow-teal backdrop-blur-sm',
  danger: 'bg-gradient-to-r from-rose-600 to-rose-700 text-white hover:shadow-[0_0_15px_rgba(244,63,94,0.3)] hover:scale-[1.02] btn-shine',
  success: 'bg-gradient-to-r from-emerald-600 to-emerald-700 text-white hover:shadow-[0_0_15px_rgba(16,185,129,0.3)] hover:scale-[1.02] btn-shine',
  warning: 'bg-gradient-to-r from-amber-600 to-amber-700 text-white hover:shadow-[0_0_15px_rgba(245,158,11,0.3)] hover:scale-[1.02] btn-shine',
  ghost: 'text-dark-300 hover:bg-dark-700/50 hover:text-dark-100 hover:shadow-glass',
  outline: 'border border-white/[0.08] text-dark-300 hover:border-accent-teal/30 hover:text-accent-teal hover:shadow-glow-teal backdrop-blur-sm',
};

const sizes = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-2.5 text-base',
  icon: 'p-2',
};

const Button = forwardRef(({ className, variant = 'primary', size = 'md', children, ...props }, ref) => {
  return (
    <button
      ref={ref}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
});

Button.displayName = 'Button';
export default Button;
