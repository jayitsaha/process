import { forwardRef } from 'react';
import { cn } from '../../lib/utils';

const Select = forwardRef(({ className, label, error, options = [], placeholder, ...props }, ref) => {
  return (
    <div className="space-y-1">
      {label && <label className="block text-sm text-dark-400">{label}</label>}
      <select
        ref={ref}
        className={cn(
          'w-full px-4 py-2.5 bg-dark-800 border rounded-lg text-dark-100 appearance-none',
          'focus:outline-none focus:ring-1 transition-colors cursor-pointer',
          error
            ? 'border-rose-500 focus:border-rose-500 focus:ring-rose-500'
            : 'border-dark-600 focus:border-accent-teal focus:ring-accent-teal',
          className
        )}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {error && <p className="text-xs text-rose-400">{error}</p>}
    </div>
  );
});

Select.displayName = 'Select';
export default Select;
