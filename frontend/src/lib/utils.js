import { clsx } from 'clsx';

export function cn(...inputs) {
  return clsx(inputs);
}

export function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

export function getRoleLabel(role) {
  const labels = {
    insurer_admin: 'Insurer Admin',
    tpa_intake: 'Intake Operator',
    tpa_processor: 'Claims Processor',
    tpa_manager: 'TPA Manager',
  };
  return labels[role] || role;
}

export function getRoleColor(role) {
  const colors = {
    insurer_admin: 'text-amber-400',
    tpa_intake: 'text-blue-400',
    tpa_processor: 'text-teal-400',
    tpa_manager: 'text-violet-400',
  };
  return colors[role] || 'text-gray-400';
}
