import { forwardRef } from 'react';
import { cn } from '../../lib/utils';

const Input = forwardRef(({ className, label, error, ...props }, ref) => {
  return (
    <div className="space-y-1">
      {label && <label className="block text-sm text-dark-400">{label}</label>}
      <input
        ref={ref}
        className={cn(
          'w-full px-4 py-2.5 bg-dark-800/60 backdrop-blur-sm border rounded-lg text-dark-100 placeholder-dark-500',
          'focus:outline-none focus:ring-2 focus:ring-accent-teal/20 focus:border-accent-teal/50 focus:shadow-glow-teal',
          'transition-all duration-300',
          error ? 'border-rose-500/50 focus:ring-rose-500/20' : 'border-white/[0.06]',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
});

Input.displayName = 'Input';
export default Input;
