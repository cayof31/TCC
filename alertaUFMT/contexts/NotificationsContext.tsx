import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import api from '../services/api';
import { AuthContext } from './AuthContexts';

export interface NotificationItem {
  id: number;
  reportId: number;
  titulo: string;
  status: string;
  mensagem: string;
  lida: boolean;
  createdAt: string;
}

interface NotificationsContextData {
  notifications: NotificationItem[];
  unreadCount: number;
  refresh: () => Promise<void>;
  markRead: (id: number) => Promise<void>;
  markAllRead: () => Promise<void>;
}

const POLL_INTERVAL_MS = 30000;

export const NotificationsContext = createContext<NotificationsContextData>(
  {} as NotificationsContextData,
);

export const NotificationsProvider = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { signed } = useContext(AuthContext);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const refresh = useCallback(async () => {
    if (!signed) {
      setNotifications([]);
      return;
    }
    try {
      const { data } = await api.get<NotificationItem[]>('/notifications');
      setNotifications(data);
    } catch {
      /* silencia erros de rede */
    }
  }, [signed]);

  // Atualiza ao logar/deslogar e faz polling periódico enquanto logado
  useEffect(() => {
    refresh();
    if (pollRef.current) clearInterval(pollRef.current);
    if (signed) {
      pollRef.current = setInterval(refresh, POLL_INTERVAL_MS);
    }
    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [signed, refresh]);

  const markRead = useCallback(async (id: number) => {
    // Otimista
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, lida: true } : n)),
    );
    try {
      await api.patch(`/notifications/${id}/read`);
    } catch {
      refresh();
    }
  }, [refresh]);

  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, lida: true })));
    try {
      await api.patch('/notifications/read-all');
    } catch {
      refresh();
    }
  }, [refresh]);

  const unreadCount = notifications.filter((n) => !n.lida).length;

  return (
    <NotificationsContext.Provider
      value={{ notifications, unreadCount, refresh, markRead, markAllRead }}
    >
      {children}
    </NotificationsContext.Provider>
  );
};
