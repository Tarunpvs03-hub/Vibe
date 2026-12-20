import { Router } from 'express';
import { body, param } from 'express-validator';
import { prisma } from '../db/client.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { getIO } from '../sockets/io.js';

export const padRouter = Router();

padRouter.use(authenticate);

async function resolveRoomAccess(type, targetId, currentUserId) {
  if (type === 'channel') {
    const membership = await prisma.channelMember.findUnique({
      where: {
        channelId_userId: {
          channelId: targetId,
          userId: currentUserId,
        },
      },
    });
    if (!membership) {
      return { errorStatus: 403, errorMessage: 'You are not a member of this channel' };
    }
    return { roomKey: `channel:${targetId}` };
  }

  if (type === 'dm') {
    const peer = await prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true },
    });
    if (!peer) {
      return { errorStatus: 404, errorMessage: 'User not found' };
    }
    const pair = [currentUserId, targetId].sort().join(':');
    return { roomKey: `dm:${pair}` };
  }

  return { errorStatus: 400, errorMessage: 'Invalid room type' };
}

const roomValidators = [
  param('type').isIn(['channel', 'dm']).withMessage('Type must be channel or dm'),
  param('id').isUUID().withMessage('Invalid room ID'),
];

// GET /api/pad/:type/:id
padRouter.get('/:type/:id', roomValidators, validate, async (req, res, next) => {
  try {
    const { type, id } = req.params;
    const access = await resolveRoomAccess(type, id, req.user.id);
    if (access.errorStatus) {
      return res.status(access.errorStatus).json({ error: access.errorMessage });
    }

    const pad = await prisma.roomPad.findUnique({
      where: { roomKey: access.roomKey },
      select: {
        roomKey: true,
        content: true,
        updatedById: true,
        updatedByName: true,
        updatedAt: true,
      },
    });

    res.json({
      pad: pad || {
        roomKey: access.roomKey,
        content: '',
        updatedById: null,
        updatedByName: null,
        updatedAt: null,
      },
    });
  } catch (err) {
    next(err);
  }
});

// PUT /api/pad/:type/:id
padRouter.put(
  '/:type/:id',
  [
    ...roomValidators,
    body('content')
      .isString()
      .withMessage('Pad content must be a string')
      .isLength({ max: 15000 })
      .withMessage('Pad content cannot exceed 15,000 characters'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { type, id } = req.params;
      const { content } = req.body;
      const access = await resolveRoomAccess(type, id, req.user.id);
      if (access.errorStatus) {
        return res.status(access.errorStatus).json({ error: access.errorMessage });
      }

      const editorName = req.user.displayName || req.user.username;
      const pad = await prisma.roomPad.upsert({
        where: { roomKey: access.roomKey },
        update: {
          content,
          updatedById: req.user.id,
          updatedByName: editorName,
        },
        create: {
          roomKey: access.roomKey,
          content,
          updatedById: req.user.id,
          updatedByName: editorName,
        },
        select: {
          roomKey: true,
          content: true,
          updatedById: true,
          updatedByName: true,
          updatedAt: true,
        },
      });

      const io = getIO();
      if (io) {
        const payload = {
          type,
          targetId: id,
          roomKey: access.roomKey,
          pad,
        };
        if (type === 'channel') {
          io.to(`channel:${id}`).emit('pad:updated', payload);
        } else {
          io.to(`user:${req.user.id}`).to(`user:${id}`).emit('pad:updated', payload);
        }
      }

      res.json({ pad });
    } catch (err) {
      next(err);
    }
  }
);
