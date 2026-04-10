import { cn } from '../../lib/utils';

const typeStyles = {
  success: 'border-emerald-500/30 bg-emerald-500/10',
  error: 'border-rose-500/30 bg-rose-500/10',
  warning: 'border-amber-500/30 bg-amber-500/10',
  info: 'border-blue-500/30 bg-blue-500/10',
};

export default function NotificationToast({ type = 'info', title, message }) {
  return (
    <div className={cn('p-3 rounded-lg border', typeStyles[type])}>
      {title && <p className="text-sm font-medium text-dark-100">{title}</p>}
      <p className="text-sm text-dark-300">{message}</p>
    </div>
  );
}
