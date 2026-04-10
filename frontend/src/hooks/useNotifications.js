import { useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import { useSocketEvent } from './useSocket';

export function useNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const addNotification = useCallback((notification) => {
    const newNotif = {
      id: Date.now(),
      timestamp: new Date(),
      read: false,
      ...notification,
    };
    setNotifications(prev => [newNotif, ...prev].slice(0, 50));
    setUnreadCount(prev => prev + 1);
    toast(notification.message, {
      icon: notification.icon || 'ℹ️',
      duration: 4000,
    });
  }, []);

  useSocketEvent('claim:assigned', useCallback((data) => {
    addNotification({
      type: 'assignment',
      message: `New claim assigned: ${data.claimNumber}`,
      claimId: data.claimId,
    });
  }, [addNotification]));

  useSocketEvent('claim:sla_warning', useCallback((data) => {
    addNotification({
      type: 'sla_warning',
      message: `SLA warning: ${data.claimNumber} is nearing deadline`,
      claimId: data.claimId,
    });
  }, [addNotification]));

  useSocketEvent('claim:sla_breached', useCallback((data) => {
    addNotification({
      type: 'sla_breach',
      message: `SLA BREACHED: ${data.claimNumber}`,
      claimId: data.claimId,
    });
  }, [addNotification]));

  useSocketEvent('claim:query_raised', useCallback((data) => {
    addNotification({
      type: 'query',
      message: `Query raised on ${data.claimNumber}`,
      claimId: data.claimId,
    });
  }, [addNotification]));

  useSocketEvent('claim:escalated', useCallback((data) => {
    addNotification({
      type: 'escalation',
      message: `Claim escalated: ${data.claimNumber}`,
      claimId: data.claimId,
    });
  }, [addNotification]));

  const markAllRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    setUnreadCount(0);
  }, []);

  return { notifications, unreadCount, markAllRead };
}
