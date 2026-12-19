import { Router } from 'express';
import { body, param } from 'express-validator';
import { prisma } from '../db/client.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';

export const usersRouter = Router();

// All routes require authentication
usersRouter.use(authenticate);

const userSelect = {
  id: true,
  username: true,
  displayName: true,
  avatarUrl: true,
  bio: true,
  isOnline: true,
  lastSeen: true,
  createdAt: true,
};

// GET /api/users - search users
usersRouter.get('/', async (req, res, next) => {
  try {
    const { q, limit = 20, offset = 0 } = req.query;

    const where = q
      ? {
          AND: [
            { id: { not: req.user.id } },
            {
              OR: [
                { username: { contains: q, mode: 'insensitive' } },
                { displayName: { contains: q, mode: 'insensitive' } },
              ],
            },
          ],
        }
      : { id: { not: req.user.id } };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: userSelect,
        take: parseInt(limit),
        skip: parseInt(offset),
        orderBy: [{ isOnline: 'desc' }, { displayName: 'asc' }],
      }),
      prisma.user.count({ where }),
    ]);

    res.json({ users, total, limit: parseInt(limit), offset: parseInt(offset) });
  } catch (error) {
    next(error);
  }
});

// PATCH /api/users/me - update own profile
usersRouter.patch(
  '/me',
  [
    body('displayName').optional().trim().isLength({ min: 1, max: 50 }),
    body('bio').optional().trim().isLength({ max: 200 }),
    body('avatarUrl')
      .optional()
      .custom((v) => v.startsWith('/uploads/') || /^https?:\/\/.+/.test(v))
      .withMessage('Invalid avatar URL'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { displayName, bio, avatarUrl } = req.body;

      const user = await prisma.user.update({
        where: { id: req.user.id },
        data: {
          ...(displayName !== undefined && { displayName }),
          ...(bio !== undefined && { bio }),
          ...(avatarUrl !== undefined && { avatarUrl }),
        },
        select: userSelect,
      });

      res.json({ user });
    } catch (error) {
      next(error);
    }
  }
);

// GET /api/users/me/conversations - get all DM conversations
usersRouter.get('/me/conversations', async (req, res, next) => {
  try {
    const messages = await prisma.message.findMany({
      where: {
        OR: [
          { senderId: req.user.id },
          { receiverId: req.user.id },
        ],
        deletedAt: null,
      },
      orderBy: { createdAt: 'desc' },
      include: {
        sender: { select: userSelect },
        receiver: { select: userSelect },
      },
    });

    const conversationMap = new Map();

    for (const msg of messages) {
      const partnerId = msg.senderId === req.user.id ? msg.receiverId : msg.senderId;
      const partner = msg.senderId === req.user.id ? msg.receiver : msg.sender;

      if (!conversationMap.has(partnerId)) {
        conversationMap.set(partnerId, {
          partner,
          lastMessage: msg,
          unreadCount: 0,
        });
      }
    }

    for (const [partnerId, conv] of conversationMap.entries()) {
      conv.unreadCount = await prisma.message.count({
        where: {
          senderId: partnerId,
          receiverId: req.user.id,
          isRead: false,
        },
      });
    }

    res.json({ conversations: Array.from(conversationMap.values()) });
  } catch (error) {
    next(error);
  }
});

// GET /api/users/:id - get user profile
usersRouter.get(
  '/:id',
  [param('id').isUUID().withMessage('Invalid user ID')],
  validate,
  async (req, res, next) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: req.params.id },
        select: userSelect,
      });

      if (!user) return res.status(404).json({ error: 'User not found' });

      res.json({ user });
    } catch (error) {
      next(error);
    }
  }
);
