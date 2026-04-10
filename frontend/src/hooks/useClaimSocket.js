import { useEffect, useRef, useCallback } from 'react';
import { io } from 'socket.io-client';

export default function useClaimSocket(claimId, handlers = {}) {
  const socketRef = useRef(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!claimId) return;

    const token = localStorage.getItem('claimflow_token');
    const socket = io(window.location.origin, {
      path: '/socket.io',
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join:claim', claimId);
    });

    socket.on('claim:updated', (data) => {
      handlersRef.current.onClaimUpdated?.(data);
    });

    socket.on('claim:status_changed', (data) => {
      handlersRef.current.onStatusChanged?.(data);
    });

    socket.on('claim:comment_added', (data) => {
      handlersRef.current.onCommentAdded?.(data);
    });

    socket.on('claim:document_added', (data) => {
      handlersRef.current.onDocumentAdded?.(data);
    });

    socket.on('claim:ai_complete', (data) => {
      handlersRef.current.onAIComplete?.(data);
    });

    socket.on('claim:sla_warning', (data) => {
      handlersRef.current.onSLAWarning?.(data);
    });

    socket.on('disconnect', () => {
      handlersRef.current.onDisconnected?.();
    });

    return () => {
      socket.emit('leave:claim', claimId);
      socket.disconnect();
      socketRef.current = null;
    };
  }, [claimId]);

  const emit = useCallback((event, data) => {
    socketRef.current?.emit(event, data);
  }, []);

  return { emit, socket: socketRef };
}
