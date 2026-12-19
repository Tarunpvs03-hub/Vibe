import { Router } from 'express';
import { param } from 'express-validator';
import { prisma } from '../db/client.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { getIO } from '../sockets/io.js';

export const friendsRouter = Router();
friendsRouter.use(authenticate);

const userSelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  bio: true,
  isOnline: true,
  lastSeen: true,
};

// GET /api/friends - get friends list
friendsRouter.get('/', async (req, res, next) => {
  try {
    const friendships = await prisma.friendship.findMany({
      where: {
        OR: [
          { initiatorId: req.user.id },
          { receiverId: req.user.id },
        ],
        status: 'ACCEPTED',
      },
      include: {
        initiator: { select: userSelect },
        receiver: { select: userSelect },
      },
    });

    const friends = friendships.map((f) => ({
      friendship: { id: f.id, createdAt: f.createdAt },
      user: f.initiatorId === req.user.id ? f.receiver : f.initiator,
    }));

    res.json({ friends });
  } catch (error) {
    next(error);
  }
});

// GET /api/friends/requests - pending incoming & outgoing friend requests
friendsRouter.get('/requests', async (req, res, next) => {
  try {
    const [incoming, outgoing] = await Promise.all([
      prisma.friendship.findMany({
        where: { receiverId: req.user.id, status: 'PENDING' },
        include: { initiator: { select: userSelect } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.friendship.findMany({
        where: { initiatorId: req.user.id, status: 'PENDING' },
        include: { receiver: { select: userSelect } },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    res.json({ requests: incoming, outgoing });
  } catch (error) {
    next(error);
  }
});

// POST /api/friends/:userId - send friend request
friendsRouter.post(
  '/:userId',
  [param('userId').isUUID()],
  validate,
  async (req, res, next) => {
    try {
      if (req.params.userId === req.user.id) {
        return res.status(400).json({ error: 'You cannot friend yourself' });
      }

      const target = await prisma.user.findUnique({ where: { id: req.params.userId } });
      if (!target) return res.status(404).json({ error: 'User not found' });

      const existing = await prisma.friendship.findFirst({
        where: {
          OR: [
            { initiatorId: req.user.id, receiverId: req.params.userId },
            { initiatorId: req.params.userId, receiverId: req.user.id },
          ],
        },
      });

      if (existing) {
        return res.status(409).json({ error: 'Friendship already exists', status: existing.status });
      }

      const friendship = await prisma.friendship.create({
        data: {
          initiatorId: req.user.id,
          receiverId: req.params.userId,
        },
        include: {
          receiver: { select: userSelect },
        },
      });

      const io = getIO();
      if (io) {
        io.to(`user:${req.params.userId}`).emit('friend:request', {
          from: req.user,
          friendshipId: friendship.id,
        });
      }

      res.status(201).json({ friendship });
    } catch (error) {
      next(error);
    }
  }
);

// PATCH /api/friends/:friendshipId/accept
friendsRouter.patch(
  '/:friendshipId/accept',
  [param('friendshipId').isUUID()],
  validate,
  async (req, res, next) => {
    try {
      const friendship = await prisma.friendship.findUnique({
        where: { id: req.params.friendshipId },
      });

      if (!friendship) return res.status(404).json({ error: 'Request not found' });
      if (friendship.receiverId !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const updated = await prisma.friendship.update({
        where: { id: req.params.friendshipId },
        data: { status: 'ACCEPTED' },
        include: {
          initiator: { select: userSelect },
          receiver: { select: userSelect },
        },
      });

      const io = getIO();
      if (io) {
        io.to(`user:${friendship.initiatorId}`).emit('friend:accepted', {
          by: req.user,
          friendshipId: updated.id,
        });
      }

      res.json({ friendship: updated });
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/friends/requests/:friendshipId - decline or cancel a pending request
friendsRouter.delete(
  '/requests/:friendshipId',
  [param('friendshipId').isUUID()],
  validate,
  async (req, res, next) => {
    try {
      const friendship = await prisma.friendship.findUnique({
        where: { id: req.params.friendshipId },
      });

      if (!friendship) return res.status(404).json({ error: 'Request not found' });
      if (friendship.receiverId !== req.user.id && friendship.initiatorId !== req.user.id) {
        return res.status(403).json({ error: 'Not authorized' });
      }

      await prisma.friendship.delete({ where: { id: req.params.friendshipId } });

      res.json({ message: 'Friend request removed' });
    } catch (error) {
      next(error);
    }
  }
);

// DELETE /api/friends/:userId - remove friend
friendsRouter.delete(
  '/:userId',
  [param('userId').isUUID()],
  validate,
  async (req, res, next) => {
    try {
      await prisma.friendship.deleteMany({
        where: {
          OR: [
            { initiatorId: req.user.id, receiverId: req.params.userId },
            { initiatorId: req.params.userId, receiverId: req.user.id },
          ],
        },
      });

      res.json({ message: 'Friend removed' });
    } catch (error) {
      next(error);
    }
  }
);
