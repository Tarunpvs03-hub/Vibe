import { Router } from 'express';
import { body, param } from 'express-validator';
import { prisma } from '../db/client.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { getIO } from '../sockets/io.js';

export const channelsRouter = Router();
channelsRouter.use(authenticate);

// GET /api/channels - list channels user is member of
channelsRouter.get('/', async (req, res, next) => {
  try {
    const channels = await prisma.channel.findMany({
      where: {
        members: { some: { userId: req.user.id } },
      },
      include: {
        _count: { select: { members: true } },
        members: {
          where: { userId: req.user.id },
          select: { role: true },
        },
        messages: {
          where: { deletedAt: null },
          take: 1,
          orderBy: { createdAt: 'desc' },
          include: {
            sender: { select: { username: true, displayName: true, avatarUrl: true } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json({ channels });
  } catch (error) {
    next(error);
  }
});

// GET /api/channels/discover - discover public channels
channelsRouter.get('/discover', async (req, res, next) => {
  try {
    const { q } = req.query;

    const channels = await prisma.channel.findMany({
      where: {
        isPrivate: false,
        ...(q && {
          OR: [
            { name: { contains: q, mode: 'insensitive' } },
            { description: { contains: q, mode: 'insensitive' } },
          ],
        }),
      },
      include: {
        _count: { select: { members: true } },
        members: {
          where: { userId: req.user.id },
          select: { id: true, role: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const formatted = channels.map((c) => ({
      ...c,
      isMember: c.members.length > 0,
    }));

    res.json({ channels: formatted });
  } catch (error) {
    next(error);
  }
});

// POST /api/channels - create a channel
channelsRouter.post(
  '/',
  [
    body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2–50 chars'),
    body('description').optional().trim().isLength({ max: 200 }),
    body('isPrivate').optional().isBoolean(),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { name, description, isPrivate = false } = req.body;
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

      if (!slug) {
        return res.status(400).json({ error: 'Channel name must contain alphanumeric characters' });
      }

      const channel = await prisma.channel.create({
        data: {
          name: slug,
          description: description || null,
          isPrivate,
          members: {
            create: { userId: req.user.id, role: 'OWNER' },
          },
        },
        include: {
          _count: { select: { members: true } },
        },
      });

      res.status(201).json({ channel });
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/channels/:id/members - list channel members
channelsRouter.get(
  '/:id/members',
  [param('id').isUUID()],
  validate,
  async (req, res, next) => {
    try {
      const membership = await prisma.channelMember.findUnique({
        where: { channelId_userId: { channelId: req.params.id, userId: req.user.id } },
      });
      if (!membership) return res.status(403).json({ error: 'Not a member of this channel' });

      const members = await prisma.channelMember.findMany({
        where: { channelId: req.params.id },
        include: {
          user: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true,
              bio: true,
              isOnline: true,
              lastSeen: true,
            },
          },
        },
        orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
      });

      res.json({ members });
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/channels/:id/messages - get channel messages
channelsRouter.get(
  '/:id/messages',
  [param('id').isUUID()],
  validate,
  async (req, res, next) => {
    try {
      const { before, limit = 50 } = req.query;

      const membership = await prisma.channelMember.findUnique({
        where: { channelId_userId: { channelId: req.params.id, userId: req.user.id } },
      });

      if (!membership) return res.status(403).json({ error: 'Not a member of this channel' });

      const messages = await prisma.channelMessage.findMany({
        where: {
          channelId: req.params.id,
          deletedAt: null,
          ...(before && { createdAt: { lt: new Date(before) } }),
        },
        include: {
          sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: parseInt(limit),
      });

      res.json({ messages: messages.reverse() });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/channels/:id/messages - send channel message
channelsRouter.post(
  '/:id/messages',
  [
    param('id').isUUID(),
    body('content').optional().trim().isLength({ min: 1, max: 2000 }),
    body('imageUrl').optional({ values: 'null' }).isString(),
    body('messageType').optional().isIn(['TEXT', 'IMAGE']),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { content, imageUrl, messageType = 'TEXT' } = req.body;

      if (!content && !imageUrl) {
        return res.status(400).json({ error: 'Message must have content or an image' });
      }

      const membership = await prisma.channelMember.findUnique({
        where: { channelId_userId: { channelId: req.params.id, userId: req.user.id } },
      });

      if (!membership) return res.status(403).json({ error: 'Not a member of this channel' });

      const message = await prisma.channelMessage.create({
        data: {
          content: content || null,
          imageUrl: imageUrl || null,
          messageType: imageUrl ? 'IMAGE' : messageType,
          channelId: req.params.id,
          senderId: req.user.id,
        },
        include: {
          sender: { select: { id: true, username: true, displayName: true, avatarUrl: true } },
        },
      });

      // Touch channel updatedAt for sorting
      await prisma.channel.update({
        where: { id: req.params.id },
        data: { updatedAt: new Date() },
      });

      const io = getIO();
      if (io) {
        io.to(`channel:${req.params.id}`).emit('channel:message', { message });
      }

      res.status(201).json({ message });
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/channels/:id/messages/:messageId - soft delete channel message
channelsRouter.delete(
  '/:id/messages/:messageId',
  [param('id').isUUID(), param('messageId').isUUID()],
  validate,
  async (req, res, next) => {
    try {
      const message = await prisma.channelMessage.findUnique({
        where: { id: req.params.messageId },
      });

      if (!message || message.channelId !== req.params.id) {
        return res.status(404).json({ error: 'Message not found' });
      }
      if (message.senderId !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized to delete this message' });
      }

      await prisma.channelMessage.update({
        where: { id: req.params.messageId },
        data: { deletedAt: new Date(), content: null, imageUrl: null },
      });

      const io = getIO();
      if (io) {
        io.to(`channel:${req.params.id}`).emit('channel:message:deleted', {
          channelId: req.params.id,
          messageId: req.params.messageId,
        });
      }

      res.json({ message: 'Message deleted' });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/channels/:id/join - join a public channel
channelsRouter.post('/:id/join', [param('id').isUUID()], validate, async (req, res, next) => {
  try {
    const channel = await prisma.channel.findUnique({
      where: { id: req.params.id },
    });

    if (!channel) return res.status(404).json({ error: 'Channel not found' });
    if (channel.isPrivate) return res.status(403).json({ error: 'Channel is private' });

    const membership = await prisma.channelMember.upsert({
      where: { channelId_userId: { channelId: req.params.id, userId: req.user.id } },
      create: { channelId: req.params.id, userId: req.user.id },
      update: {},
    });

    res.json({ membership, channel });
  } catch (error) {
    next(error);
  }
});

// DELETE /api/channels/:id/leave - leave a channel
channelsRouter.delete('/:id/leave', [param('id').isUUID()], validate, async (req, res, next) => {
  try {
    await prisma.channelMember.delete({
      where: { channelId_userId: { channelId: req.params.id, userId: req.user.id } },
    });

    res.json({ message: 'Left channel successfully' });
  } catch (error) {
    next(error);
  }
});
