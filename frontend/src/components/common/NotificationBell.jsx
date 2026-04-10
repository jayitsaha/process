import { useState, useRef, useEffect } from 'react';
import { HiBell } from 'react-icons/hi';
import { useNotifications } from '../../hooks/useNotifications';
import { formatTimeAgo } from '../../lib/formatters';
import { cn } from '../../lib/utils';

export default function NotificationBell() {
  const { notifications, unreadCount, markAllRead } = useNotifications();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => { setOpen(!open); if (!open) markAllRead(); }}
        className="p-2 rounded-lg hover:bg-dark-700 text-dark-400 transition-colors relative"
      >
        <HiBell className="w-5 h-5" />
        {unreadCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 bg-dark-800 border border-dark-600 rounded-xl shadow-2xl z-50 animate-slide-down overflow-hidden">
          <div className="p-3 border-b border-dark-700 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-dark-200">Notifications</h3>
            {notifications.length > 0 && (
              <button onClick={markAllRead} className="text-xs text-accent-teal hover:underline">Mark all read</button>
            )}
          </div>
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="p-4 text-sm text-dark-500 text-center">No notifications</p>
            ) : (
              notifications.slice(0, 10).map((n) => (
                <div key={n.id} className={cn('p-3 border-b border-dark-800 hover:bg-dark-700 transition-colors', !n.read && 'bg-dark-750')}>
                  <p className="text-sm text-dark-200">{n.message}</p>
                  <p className="text-xs text-dark-500 mt-1">{formatTimeAgo(n.timestamp)}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
