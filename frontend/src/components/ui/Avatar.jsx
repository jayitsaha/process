import { cn } from '../../lib/utils';
import { getInitials } from '../../lib/utils';

const sizes = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
};

export default function Avatar({ name, src, size = 'md', className }) {
  if (src) {
    return <img src={src} alt={name} className={cn('rounded-full object-cover', sizes[size], className)} />;
  }
  return (
    <div className={cn('rounded-full bg-gradient-to-br from-accent-teal to-accent-violet flex items-center justify-center font-medium text-white', sizes[size], className)}>
      {getInitials(name)}
    </div>
  );
}
