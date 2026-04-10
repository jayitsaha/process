import { useState, useEffect, useCallback } from 'react';

export default function useSLATimer(deadline) {
  const [remaining, setRemaining] = useState(null);
  const [isBreached, setIsBreached] = useState(false);
  const [urgency, setUrgency] = useState('safe');

  const calculate = useCallback(() => {
    if (!deadline) return;
    const diff = new Date(deadline) - new Date();
    const ms = Math.max(0, diff);
    setRemaining(ms);
    setIsBreached(diff <= 0);

    if (diff <= 0) {
      setUrgency('breached');
    } else if (diff < 30 * 60 * 1000) {
      setUrgency('critical');
    } else if (diff < 2 * 60 * 60 * 1000) {
      setUrgency('warning');
    } else {
      setUrgency('safe');
    }
  }, [deadline]);

  useEffect(() => {
    if (!deadline) return;
    calculate();
    const interval = setInterval(calculate, 1000);
    return () => clearInterval(interval);
  }, [deadline, calculate]);

  const hours = remaining !== null ? Math.floor(remaining / 3600000) : 0;
  const minutes = remaining !== null ? Math.floor((remaining % 3600000) / 60000) : 0;
  const seconds = remaining !== null ? Math.floor((remaining % 60000) / 1000) : 0;

  const formatted = remaining === null
    ? '--:--:--'
    : `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  const shortFormatted = remaining === null
    ? '--'
    : hours > 0
      ? `${hours}h ${minutes}m`
      : `${minutes}m ${seconds}s`;

  return {
    remaining,
    isBreached,
    urgency,
    hours,
    minutes,
    seconds,
    formatted,
    shortFormatted,
  };
}
