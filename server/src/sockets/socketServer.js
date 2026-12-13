import mongoose from 'mongoose';
import { Server } from 'socket.io';
import { corsOptions } from '../config/cors.js';
import Membership from '../models/Membership.js';
import User from '../models/User.js';
import { verifyAuthToken } from '../utils/tokenUtils.js';

let ioInstance = null;

// Map<workspaceId, Map<userId, { userId, name, avatar, sockets: Set<string> }>>
const workspacePresence = new Map();

const getPresenceSnapshot = (workspaceId) => {
  const membersMap = workspacePresence.get(workspaceId);
  if (!membersMap) return [];
  return Array.from(membersMap.values()).map(({ userId, name, avatar }) => ({
    userId,
    name,
    avatar,
  }));
};

const addPresence = (workspaceId, user, socketId) => {
  if (!workspacePresence.has(workspaceId)) {
    workspacePresence.set(workspaceId, new Map());
  }
  const membersMap = workspacePresence.get(workspaceId);
  const uid = user._id.toString();
  if (!membersMap.has(uid)) {
    membersMap.set(uid, {
      userId: uid,
      name: user.name,
      avatar: user.avatar || null,
      sockets: new Set(),
    });
  }
  membersMap.get(uid).sockets.add(socketId);
};

const removePresence = (workspaceId, userId, socketId) => {
  const membersMap = workspacePresence.get(workspaceId);
  if (!membersMap) return false;
  const entry = membersMap.get(userId);
  if (!entry) return false;
  entry.sockets.delete(socketId);
  if (entry.sockets.size === 0) {
    membersMap.delete(userId);
  }
  if (membersMap.size === 0) {
    workspacePresence.delete(workspaceId);
  }
  return true;
};

export const initSocketServer = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: corsOptions,
  });

  ioInstance.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '');

      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = verifyAuthToken(token);
      if (typeof decoded?.sub !== 'string' || !mongoose.Types.ObjectId.isValid(decoded.sub)) {
        return next(new Error('Invalid token'));
      }

      const user = await User.findById(decoded.sub);
      if (!user || !user.isActive) {
        return next(new Error('Unauthorized'));
      }

      socket.user = user;
      socket.joinedWorkspaces = new Set();
      return next();
    } catch {
      return next(new Error('Authentication failed'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const userId = socket.user._id.toString();
    socket.join(`user:${userId}`);

    socket.on('workspace:join', async (workspaceId, ack) => {
      try {
        if (!workspaceId || !mongoose.Types.ObjectId.isValid(workspaceId)) {
          if (typeof ack === 'function') ack({ success: false, message: 'Invalid workspace ID' });
          return;
        }

        const membership = await Membership.findOne({
          workspaceId,
          userId: socket.user._id,
        });

        if (!membership) {
          if (typeof ack === 'function') ack({ success: false, message: 'Workspace access denied' });
          return;
        }

        const room = `workspace:${workspaceId}`;
        socket.join(room);
        socket.joinedWorkspaces.add(workspaceId);
        addPresence(workspaceId, socket.user, socket.id);

        ioInstance.to(room).emit('workspace:presence', {
          workspaceId,
          onlineUsers: getPresenceSnapshot(workspaceId),
        });

        if (typeof ack === 'function') {
          ack({ success: true, onlineUsers: getPresenceSnapshot(workspaceId) });
        }
      } catch {
        if (typeof ack === 'function') ack({ success: false, message: 'Failed to join workspace' });
      }
    });

    socket.on('workspace:leave', (workspaceId) => {
      if (!workspaceId || !socket.joinedWorkspaces.has(workspaceId)) return;
      const room = `workspace:${workspaceId}`;
      socket.leave(room);
      socket.joinedWorkspaces.delete(workspaceId);
      if (removePresence(workspaceId, userId, socket.id)) {
        ioInstance.to(room).emit('workspace:presence', {
          workspaceId,
          onlineUsers: getPresenceSnapshot(workspaceId),
        });
      }
    });

    socket.on('disconnect', () => {
      for (const workspaceId of socket.joinedWorkspaces) {
        if (removePresence(workspaceId, userId, socket.id)) {
          ioInstance.to(`workspace:${workspaceId}`).emit('workspace:presence', {
            workspaceId,
            onlineUsers: getPresenceSnapshot(workspaceId),
          });
        }
      }
      socket.joinedWorkspaces.clear();
    });
  });

  return ioInstance;
};

export const kickUserFromWorkspace = async (userId, workspaceId) => {
  if (!ioInstance || !userId || !workspaceId) return;
  const uid = userId.toString();
  const wsId = workspaceId.toString();
  const room = `workspace:${wsId}`;

  const userSockets = await ioInstance.in(`user:${uid}`).fetchSockets();
  let removedAny = false;
  for (const sock of userSockets) {
    sock.leave(room);
    sock.joinedWorkspaces?.delete(wsId);
    if (removePresence(wsId, uid, sock.id)) {
      removedAny = true;
    }
  }

  ioInstance.to(`user:${uid}`).emit('workspace:revoked', { workspaceId: wsId });
  if (removedAny) {
    ioInstance.to(room).emit('workspace:presence', {
      workspaceId: wsId,
      onlineUsers: getPresenceSnapshot(wsId),
    });
  }
};

export const emitToWorkspace = (workspaceId, event, payload) => {
  if (!ioInstance || !workspaceId) return;
  ioInstance.to(`workspace:${workspaceId.toString()}`).emit(event, payload);
};

export const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
};
