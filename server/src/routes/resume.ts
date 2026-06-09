import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { getResume, storeResume } from '../services/dbActions';
import { cacheInvalidateUser } from '../cache';
import type { SessionUser } from './auth';

import type { Router as ExpressRouter } from 'express';
const router: ExpressRouter = Router();

router.get('/resume', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as SessionUser).id;
    const resume = await getResume(userId);
    res.json({ resume: resume ?? null });
  } catch (err) {
    next(err);
  }
});

router.post('/resume', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as SessionUser).id;
    await storeResume(userId, req.body);
    cacheInvalidateUser(userId);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
