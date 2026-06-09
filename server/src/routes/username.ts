import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getUsernameById, updateUsername } from '../services/dbActions';
import { cacheInvalidateUser, cacheInvalidateUsername } from '../cache';
import type { SessionUser } from './auth';

import type { Router as ExpressRouter } from 'express';
const router: ExpressRouter = Router();

router.get('/username', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as SessionUser).id;
    const username = await getUsernameById(userId);
    res.json({ username });
  } catch (err) {
    next(err);
  }
});

router.post('/username', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as SessionUser).id;
    const { username } = req.body as { username: string };

    if (!username || typeof username !== 'string') {
      res.status(400).json({ error: 'username is required' });
      return;
    }

    const oldUsername = await getUsernameById(userId);
    const updated = await updateUsername(userId, username.toLowerCase().trim());

    if (!updated) {
      res.status(400).json({ error: 'Username already taken or invalid' });
      return;
    }

    if (oldUsername) cacheInvalidateUsername(oldUsername);
    cacheInvalidateUsername(username);
    cacheInvalidateUser(userId);

    res.json({ username });
  } catch (err) {
    next(err);
  }
});

export default router;
