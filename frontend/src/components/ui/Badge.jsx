import { cn } from '../../lib/utils';

const variants = {
  default: 'bg-dark-700 text-dark-300',
  teal: 'bg-teal-500/20 text-teal-400 shadow-[0_0_8px_rgba(20,184,166,0.2)]',
  violet: 'bg-violet-500/20 text-violet-400 shadow-[0_0_8px_rgba(139,92,246,0.2)]',
  emerald: 'bg-emerald-500/20 text-emerald-400 shadow-[0_0_8px_rgba(16,185,129,0.2)]',
  amber: 'bg-amber-500/20 text-amber-400 shadow-[0_0_8px_rgba(245,158,11,0.2)]',
  rose: 'bg-rose-500/20 text-rose-400 shadow-[0_0_8px_rgba(244,63,94,0.2)]',
  blue: 'bg-blue-500/20 text-blue-400 shadow-[0_0_8px_rgba(59,130,246,0.2)]',
  orange: 'bg-orange-500/20 text-orange-400',
  gray: 'bg-gray-500/20 text-gray-400',
};

export default function Badge({ children, variant = 'default', className, ...props }) {
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
