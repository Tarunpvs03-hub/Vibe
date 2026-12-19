import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { prisma } from '../db/client.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { getIO } from '../sockets/io.js';

export const messagesRouter = Router();
messagesRouter.use(authenticate);

const messageInclude = {
  sender: {
    select: { id: true, username: true, displayName: true, avatarUrl: true },
  },
  receiver: {
    select: { id: true, username: true, displayName: true, avatarUrl: true },
  },
};

// GET /api/messages/:userId - get DM conversation with a user
messagesRouter.get(
  '/:userId',
  [
    param('userId').isUUID(),
    query('limit').optional().isInt({ min: 1, max: 50 }),
    query('before').optional().isISO8601(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { userId } = req.params;
      const { limit = 50, before } = req.query;

      const messages = await prisma.message.findMany({
        where: {
          OR: [
            { senderId: req.user.id, receiverId: userId },
            { senderId: userId, receiverId: req.user.id },
          ],
          deletedAt: null,
          ...(before && { createdAt: { lt: new Date(before) } }),
        },
        include: messageInclude,
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit),
      });

      // Mark received messages as read
      const updated = await prisma.message.updateMany({
        where: {
          senderId: userId,
          receiverId: req.user.id,
          isRead: false,
        },
        data: { isRead: true },
      });

      if (updated.count > 0) {
        const io = getIO();
        if (io) {
          io.to(`user:${userId}`).emit('messages:read', { readBy: req.user.id });
        }
      }

      res.json({ messages: messages.reverse() });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/messages/:userId - send a DM
messagesRouter.post(
  '/:userId',
  [
    param('userId').isUUID(),
    body('content').optional({ values: 'null' }).trim().isLength({ min: 1, max: 2000 }),
    body('imageUrl').optional({ values: 'null' }).isString(),
    body('messageType').optional().isIn(['TEXT', 'IMAGE']),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { userId } = req.params;
      const { content, imageUrl, messageType = 'TEXT' } = req.body;

      if (!content && !imageUrl) {
        return res.status(400).json({ error: 'Message must have content or an image' });
      }

      const receiver = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, username: true },
      });

      if (!receiver) return res.status(404).json({ error: 'User not found' });

      const message = await prisma.message.create({
        data: {
          content: content || null,
          imageUrl: imageUrl || null,
          messageType: imageUrl ? 'IMAGE' : messageType,
          senderId: req.user.id,
          receiverId: userId,
        },
        include: messageInclude,
      });

      const io = getIO();
      if (io) {
        io.to(`user:${userId}`).emit('message:new', { message });
        io.to(`user:${req.user.id}`).emit('message:new', { message });
      }

      res.status(201).json({ message });
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/messages/:messageId - soft delete a message
messagesRouter.delete(
  '/:messageId',
  [param('messageId').isUUID()],
  validate,
  async (req, res, next) => {
    try {
      const message = await prisma.message.findUnique({
        where: { id: req.params.messageId },
      });

      if (!message) return res.status(404).json({ error: 'Message not found' });
      if (message.senderId !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized to delete this message' });
      }

      await prisma.message.update({
        where: { id: req.params.messageId },
        data: { deletedAt: new Date(), content: null, imageUrl: null },
      });

      const io = getIO();
      if (io) {
        io.to(`user:${message.receiverId}`).emit('message:deleted', {
          messageId: message.id,
          senderId: message.senderId,
          receiverId: message.receiverId,
        });
        io.to(`user:${message.senderId}`).emit('message:deleted', {
          messageId: message.id,
          senderId: message.senderId,
          receiverId: message.receiverId,
        });
      }

      res.json({ message: 'Message deleted' });
    } catch (error) {
      next(error);
    }
  }
);
