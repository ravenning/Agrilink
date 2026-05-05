import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import toast from 'react-hot-toast';

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  const socketRef = useRef(null);
  const [connected, setConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [liveGPS, setLiveGPS] = useState([]);

  useEffect(() => {
    if (!isAuthenticated || !token) return;

    const socket = io(process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000', {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 2000,
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      console.log('🔌 Socket connected:', socket.id);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    // ── Contract Events ───────────────────────────────────────────
    socket.on('new_contract_request', ({ message, contract }) => {
      toast(`📋 ${message}`, { duration: 5000 });
      addNotification({ type: 'contract_request', message, data: contract });
    });

    socket.on('contract_approved', ({ message, contractNumber }) => {
      toast.success(`✅ ${message} (${contractNumber})`, { duration: 5000 });
      addNotification({ type: 'contract_approved', message });
    });

    socket.on('contract_rejected', ({ message, reason }) => {
      toast.error(`❌ ${message}`, { duration: 5000 });
      addNotification({ type: 'contract_rejected', message, data: { reason } });
    });

    // ── GPS Events ────────────────────────────────────────────────
    socket.on('gps_received', (ping) => {
      setLiveGPS(prev => {
        const filtered = prev.filter(p => p.userId !== ping.userId);
        return [...filtered, ping].slice(-50); // keep last 50
      });
    });

    socket.on('gps_confirmed', ({ latitude, longitude }) => {
      console.log(`📍 GPS confirmed: [${latitude}, ${longitude}]`);
    });

    // ── Dispute Events ────────────────────────────────────────────
    socket.on('dispute_filed', ({ message, contractNumber }) => {
      toast(`⚠️ ${message}`, { duration: 6000 });
      addNotification({ type: 'dispute', message });
    });

    // ── Account Events ────────────────────────────────────────────
    socket.on('account_suspended', ({ message }) => {
      toast.error(message, { duration: 0 }); // persistent
    });

    // ── Messages ──────────────────────────────────────────────────
    socket.on('new_message', ({ from, message }) => {
      toast(`💬 ${from.name}: ${message.substring(0, 50)}...`, { duration: 4000 });
      addNotification({ type: 'message', message: `${from.name}: ${message}`, data: { from } });
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [isAuthenticated, token]);

  const addNotification = (notif) => {
    setNotifications(prev => [{ ...notif, id: Date.now(), read: false, timestamp: new Date() }, ...prev].slice(0, 50));
  };

  const markRead = (id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const sendGPS = (data) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('gps_update', data);
    }
  };

  const sendMessage = (recipientId, contractId, message) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit('send_message', { recipientId, contractId, message });
    }
  };

  const watchLand = (landId) => {
    socketRef.current?.emit('watch_land', { landId });
  };

  const joinContract = (contractId) => {
    socketRef.current?.emit('join_contract', { contractId });
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <SocketContext.Provider value={{
      socket: socketRef.current,
      connected,
      notifications,
      unreadCount,
      liveGPS,
      markRead,
      sendGPS,
      sendMessage,
      watchLand,
      joinContract,
    }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used within SocketProvider');
  return ctx;
};
