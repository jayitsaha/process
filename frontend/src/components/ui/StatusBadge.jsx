import { STATUS_COLORS } from '../../lib/constants';

export default function StatusBadge({ status }) {
  const config = STATUS_COLORS[status] || { bg: 'bg-gray-500/20', text: 'text-gray-400', label: status };
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
      {config.label}
    </span>
  );
}
