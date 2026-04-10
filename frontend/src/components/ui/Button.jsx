import { forwardRef } from 'react';
import { cn } from '../../lib/utils';

const variants = {
  primary: 'bg-gradient-to-r from-accent-teal to-teal-600 text-white hover:opacity-90',
  secondary: 'bg-dark-700 text-dark-200 border border-dark-600 hover:bg-dark-600',
  danger: 'bg-gradient-to-r from-rose-600 to-rose-700 text-white hover:opacity-90',
  success: 'bg-gradient-to-r from-emerald-600 to-emerald-700 text-white hover:opacity-90',
  warning: 'bg-gradient-to-r from-amber-600 to-amber-700 text-white hover:opacity-90',
  ghost: 'text-dark-300 hover:bg-dark-700 hover:text-dark-100',
  outline: 'border border-dark-600 text-dark-300 hover:bg-dark-700 hover:text-dark-100',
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
