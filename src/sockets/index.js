import jwt from 'jsonwebtoken';
import { prisma } from '../db/client.js';

// Map of userId -> Set of socket IDs
const onlineUsers = new Map();

export const initializeSocket = (io) => {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;

      if (!token) {
        return next(new Error('Authentication token required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, username: true, displayName: true, avatarUrl: true },
      });

      if (!user) return next(new Error('User not found'));

      socket.user = user;
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', async (socket) => {
    const userId = socket.user.id;
    console.log(`🔌 User connected: ${socket.user.username} (${socket.id})`);

    if (!onlineUsers.has(userId)) {
      onlineUsers.set(userId, new Set());
    }
    onlineUsers.get(userId).add(socket.id);

    socket.join(`user:${userId}`);

    await prisma.user.update({
      where: { id: userId },
      data: { isOnline: true },
    }).catch(() => {});

    // Send full list of currently online users to this newly connected client
    socket.emit('users:online_list', { userIds: Array.from(onlineUsers.keys()) });

    // Broadcast to others that this user came online
    io.emit('user:online', { userId, isOnline: true });

    // Join all channels user belongs to
    const memberships = await prisma.channelMember.findMany({
      where: { userId },
      select: { channelId: true },
    });

    for (const { channelId } of memberships) {
      socket.join(`channel:${channelId}`);
    }

    // Typing indicators (DM)
    socket.on('typing:start', ({ receiverId }) => {
      if (!receiverId) return;
      io.to(`user:${receiverId}`).emit('typing:start', {
        senderId: userId,
        senderName: socket.user.displayName || socket.user.username,
      });
    });

    socket.on('typing:stop', ({ receiverId }) => {
      if (!receiverId) return;
      io.to(`user:${receiverId}`).emit('typing:stop', { senderId: userId });
    });

    // Typing indicators (Channel)
    socket.on('channel:typing:start', ({ channelId }) => {
      if (!channelId) return;
      socket.to(`channel:${channelId}`).emit('channel:typing:start', {
        channelId,
        senderId: userId,
        senderName: socket.user.displayName || socket.user.username,
      });
    });

    socket.on('channel:typing:stop', ({ channelId }) => {
      if (!channelId) return;
      socket.to(`channel:${channelId}`).emit('channel:typing:stop', {
        channelId,
        senderId: userId,
      });
    });

    // Mark messages as read
    socket.on('messages:read', async ({ senderId }) => {
      if (!senderId) return;
      await prisma.message.updateMany({
        where: { senderId, receiverId: userId, isRead: false },
        data: { isRead: true },
      });

      io.to(`user:${senderId}`).emit('messages:read', { readBy: userId });
    });

    // Join a channel room
    socket.on('channel:join', ({ channelId }) => {
      if (channelId) socket.join(`channel:${channelId}`);
    });

    // Live Room Pad editing indicator
    socket.on('pad:typing', ({ type, targetId }) => {
      if (!type || !targetId) return;
      const editorName = socket.user.displayName || socket.user.username;
      if (type === 'channel') {
        socket.to(`channel:${targetId}`).emit('pad:typing', {
          type,
          targetId,
          editorId: userId,
          editorName,
        });
      } else if (type === 'dm') {
        io.to(`user:${targetId}`).emit('pad:typing', {
          type,
          targetId: userId,
          editorId: userId,
          editorName,
        });
      }
    });

    // Disconnect
    socket.on('disconnect', async () => {
      console.log(`🔌 User disconnected: ${socket.user.username}`);

      const userSockets = onlineUsers.get(userId);
      if (userSockets) {
        userSockets.delete(socket.id);

        if (userSockets.size === 0) {
          onlineUsers.delete(userId);

          await prisma.user.update({
            where: { id: userId },
            data: { isOnline: false, lastSeen: new Date() },
          }).catch(() => {});

          io.emit('user:online', { userId, isOnline: false });
        }
      }
    });
  });
};
