import { useEffect, useCallback } from 'react';
import { useSocket as useSocketContext } from '../context/SocketContext';

export function useSocketEvent(event, handler) {
  const { socket } = useSocketContext();

  useEffect(() => {
    if (!socket) return;
    socket.on(event, handler);
    return () => socket.off(event, handler);
  }, [socket, event, handler]);
}

export function useSocketEmit() {
  const { socket } = useSocketContext();
  return useCallback((event, data) => {
    if (socket) socket.emit(event, data);
  }, [socket]);
}
