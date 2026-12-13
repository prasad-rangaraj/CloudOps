import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { useQueryClient } from '@tanstack/react-query';
import { useAuth } from './AuthContext';
import { useWorkspace } from './WorkspaceContext';
import { useToast } from './ToastContext';

const SocketContext = createContext(null);

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

export const SocketProvider = ({ children }) => {
  const { token, isAuthenticated } = useAuth();
  const { activeWorkspaceId } = useWorkspace();
  const queryClient = useQueryClient();
  const toast = useToast();

  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const activeWorkspaceIdRef = useRef(activeWorkspaceId);

  useEffect(() => {
    activeWorkspaceIdRef.current = activeWorkspaceId;
  }, [activeWorkspaceId]);

  useEffect(() => {
    if (!isAuthenticated || !token) {
      setSocket(null);
      setConnected(false);
      setOnlineUsers([]);
      return;
    }

    const socketClient = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    socketClient.on('connect', () => setConnected(true));
    socketClient.on('disconnect', () => {
      setConnected(false);
      setOnlineUsers([]);
    });

    socketClient.on('workspace:presence', ({ workspaceId, onlineUsers: users }) => {
      if (workspaceId === activeWorkspaceIdRef.current) {
        setOnlineUsers(users || []);
      }
    });

    socketClient.on('incident:created', ({ incident }) => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      toast.info(`New incident ${incident.incidentNumber}: ${incident.title}`);
    });

    socketClient.on('incident:updated', ({ incident }) => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.invalidateQueries({ queryKey: ['incident', incident._id] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['incident-activities', incident._id] });
    });

    socketClient.on('incident:assigned', () => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
    });

    socketClient.on('incident:deleted', ({ incidentId }) => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.removeQueries({ queryKey: ['incident', incidentId] });
    });

    socketClient.on('comment:created', ({ incidentId }) => {
      queryClient.invalidateQueries({ queryKey: ['comments', incidentId] });
      queryClient.invalidateQueries({ queryKey: ['incident-activities', incidentId] });
    });

    socketClient.on('workspace:activity', () => {
      queryClient.invalidateQueries({ queryKey: ['analytics'] });
      queryClient.invalidateQueries({ queryKey: ['workspace-activities'] });
    });

    socketClient.on('notification:new', ({ notification }) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      if (notification?.message) {
        toast.info(notification.message);
      }
    });

    socketClient.on('workspace:revoked', ({ workspaceId }) => {
      queryClient.invalidateQueries({ queryKey: ['workspaces'] });
      if (workspaceId === activeWorkspaceIdRef.current) {
        setOnlineUsers([]);
        toast.error('Your access to this workspace was revoked');
      }
    });

    setSocket(socketClient);

    return () => {
      socketClient.disconnect();
    };
  }, [isAuthenticated, token, queryClient]);

  useEffect(() => {
    if (!socket || !connected || !activeWorkspaceId) return;

    socket.emit('workspace:join', activeWorkspaceId, (ack) => {
      if (ack?.success) {
        setOnlineUsers(ack.onlineUsers || []);
      }
    });

    return () => {
      socket.emit('workspace:leave', activeWorkspaceId);
    };
  }, [socket, connected, activeWorkspaceId]);

  return (
    <SocketContext.Provider value={{ socket, connected, onlineUsers }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSocket must be used inside SocketProvider');
  return ctx;
};
