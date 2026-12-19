import { Router } from 'express';
import { body } from 'express-validator';
import bcrypt from 'bcryptjs';
import rateLimit from 'express-rate-limit';
import { prisma } from '../db/client.js';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/authenticate.js';
import {
  generateTokens,
  saveRefreshToken,
  revokeRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt.js';

export const authRouter = Router();

const authAttemptLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts, please try again later.' },
});

// POST /api/auth/register
authRouter.post(
  '/register',
  authAttemptLimiter,
  [
    body('username')
      .trim()
      .isLength({ min: 3, max: 24 })
      .withMessage('Username must be 3–24 characters')
      .matches(/^[a-zA-Z0-9_.-]+$/)
      .withMessage('Username can only use letters, numbers, _, ., or -'),
    body('email').trim().isEmail().normalizeEmail().withMessage('Please enter a valid email address'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
    body('displayName').optional({ values: 'falsy' }).trim().isLength({ max: 50 }),
  ],
  validate,
  async (req, res, next) => {
    try {
      const { username, email, password, displayName } = req.body;

      const existing = await prisma.user.findFirst({
        where: { OR: [{ email }, { username }] },
      });

      if (existing) {
        return res.status(409).json({
          error: existing.email === email
            ? 'An account with this email already exists'
            : 'That username is already taken',
        });
      }

      const passwordHash = await bcrypt.hash(password, 12);

      const user = await prisma.user.create({
        data: {
          username,
          email,
          passwordHash,
          displayName: displayName || username,
          avatarUrl: `https://api.dicebear.com/9.x/initials/svg?seed=${encodeURIComponent(displayName || username)}&backgroundColor=0f172a,1e293b,064e3b`,
        },
        select: {
          id: true,
          username: true,
          email: true,
          displayName: true,
          avatarUrl: true,
          bio: true,
          createdAt: true,
        },
      });

      const generalChannel = await prisma.channel.findFirst({
        where: { name: 'general', isPrivate: false },
      });
      if (generalChannel) {
        await prisma.channelMember
          .create({ data: { channelId: generalChannel.id, userId: user.id } })
          .catch(() => {});
      }

      const { accessToken, refreshToken } = generateTokens(user.id);
      await saveRefreshToken(user.id, refreshToken);

      res.status(201).json({
        user,
        accessToken,
        refreshToken,
      });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/auth/login (accepts email or username)
authRouter.post(
  '/login',
  authAttemptLimiter,
  [
    body('email').optional({ values: 'falsy' }).trim(),
    body('identifier').optional({ values: 'falsy' }).trim(),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  async (req, res, next) => {
    try {
      const rawIdentifier = (req.body.identifier || req.body.email || '').trim();
      const { password } = req.body;

      if (!rawIdentifier) {
        return res.status(400).json({
          error: 'Email or username is required',
          details: [{ field: 'email', message: 'Email or username is required' }],
        });
      }

      const isEmail = rawIdentifier.includes('@');
      const user = await prisma.user.findUnique({
        where: isEmail ? { email: rawIdentifier.toLowerCase() } : { username: rawIdentifier },
      });

      if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      const passwordMatch = await bcrypt.compare(password, user.passwordHash);
      if (!passwordMatch) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }

      await prisma.user.update({
        where: { id: user.id },
        data: { isOnline: true },
      });

      const { accessToken, refreshToken } = generateTokens(user.id);
      await saveRefreshToken(user.id, refreshToken);

      const { passwordHash: _, ...userWithoutPassword } = user;

      res.json({
        user: { ...userWithoutPassword, isOnline: true },
        accessToken,
        refreshToken,
      });
    } catch (error) {
      next(error);
    }
  }
);

// POST /api/auth/refresh
authRouter.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ error: 'Refresh token required' });
    }

    const decoded = await verifyRefreshToken(refreshToken);
    await revokeRefreshToken(refreshToken);

    const { accessToken, refreshToken: newRefreshToken } = generateTokens(decoded.userId);
    await saveRefreshToken(decoded.userId, newRefreshToken);

    res.json({ accessToken, refreshToken: newRefreshToken });
  } catch {
    res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
});

// POST /api/auth/logout
authRouter.post('/logout', authenticate, async (req, res, next) => {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      await revokeRefreshToken(refreshToken);
    }

    await prisma.user.update({
      where: { id: req.user.id },
      data: { isOnline: false, lastSeen: new Date() },
    });

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
});

// GET /api/auth/me
authRouter.get('/me', authenticate, (req, res) => {
  res.json({ user: req.user });
});
