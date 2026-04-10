import { useEffect, useRef, useState, useCallback } from 'react';
import { io } from 'socket.io-client';

const MANAGER_EVENTS = [
  'claim:created',
  'claim:status_changed',
  'claim:sla_warning',
  'claim:sla_breached',
  'claim:escalated',
  'claim:decision',
  'dashboard:update',
];

export default function useManagerSocket(handlers = {}) {
  const socketRef = useRef(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  const [connected, setConnected] = useState(false);
  const [events, setEvents] = useState([]);
  const [stats, setStats] = useState({
    claimsCreated: 0,
    statusChanges: 0,
    slaWarnings: 0,
    slaBreaches: 0,
    escalations: 0,
    decisions: 0,
  });

  const addEvent = useCallback((type, data) => {
    const event = {
      id: Date.now() + Math.random(),
      type,
      data,
      timestamp: new Date(),
    };
    setEvents(prev => [event, ...prev].slice(0, 50)); // Keep last 50 events
    return event;
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('claimflow_token');
    const socket = io(window.location.origin, {
      path: '/socket.io',
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join:manager');
      handlersRef.current.onConnected?.();
    });

    socket.on('disconnect', () => {
      setConnected(false);
      handlersRef.current.onDisconnected?.();
    });

    socket.on('claim:created', (data) => {
      addEvent('claim:created', data);
      setStats(prev => ({ ...prev, claimsCreated: prev.claimsCreated + 1 }));
      handlersRef.current.onClaimCreated?.(data);
    });

    socket.on('claim:status_changed', (data) => {
      addEvent('claim:status_changed', data);
      setStats(prev => ({ ...prev, statusChanges: prev.statusChanges + 1 }));
      handlersRef.current.onStatusChanged?.(data);
    });

    socket.on('claim:sla_warning', (data) => {
      addEvent('claim:sla_warning', data);
      setStats(prev => ({ ...prev, slaWarnings: prev.slaWarnings + 1 }));
      handlersRef.current.onSLAWarning?.(data);
    });

    socket.on('claim:sla_breached', (data) => {
      addEvent('claim:sla_breached', data);
      setStats(prev => ({ ...prev, slaBreaches: prev.slaBreaches + 1 }));
      handlersRef.current.onSLABreached?.(data);
    });

    socket.on('claim:escalated', (data) => {
      addEvent('claim:escalated', data);
      setStats(prev => ({ ...prev, escalations: prev.escalations + 1 }));
      handlersRef.current.onEscalated?.(data);
    });

    socket.on('claim:decision', (data) => {
      addEvent('claim:decision', data);
      setStats(prev => ({ ...prev, decisions: prev.decisions + 1 }));
      handlersRef.current.onDecision?.(data);
    });

    socket.on('dashboard:update', (data) => {
      addEvent('dashboard:update', data);
      handlersRef.current.onDashboardUpdate?.(data);
    });

    return () => {
      socket.emit('leave:manager');
      socket.disconnect();
      socketRef.current = null;
    };
  }, [addEvent]);

  const emit = useCallback((event, data) => {
    socketRef.current?.emit(event, data);
  }, []);

  const clearEvents = useCallback(() => {
    setEvents([]);
  }, []);

  const resetStats = useCallback(() => {
    setStats({
      claimsCreated: 0,
      statusChanges: 0,
      slaWarnings: 0,
      slaBreaches: 0,
      escalations: 0,
      decisions: 0,
    });
  }, []);

  return {
    connected,
    events,
    stats,
    emit,
    clearEvents,
    resetStats,
    socket: socketRef,
  };
}
