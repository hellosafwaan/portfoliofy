import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import sql from '../db';
import { deleteS3File } from '../services/deleteS3';
import { cacheInvalidateUser } from '../cache';
import type { SessionUser } from './auth';
import { config } from '../config';

import type { Router as ExpressRouter } from 'express';
const router: ExpressRouter = Router();

router.post('/user/avatar', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as SessionUser).id;
    const { key } = req.body as { key: string };

    if (!key) {
      res.status(400).json({ error: 'key is required' });
      return;
    }

    const url = config.CDN_URL ? `${config.CDN_URL}/${key}` : key;

    await sql`UPDATE users SET custom_image = ${url} WHERE id = ${userId}`;
    cacheInvalidateUser(userId);
    res.json({ url });
  } catch (err) {
    next(err);
  }
});

router.delete('/user/avatar', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as SessionUser).id;
    const { key, bucket } = req.body as { key?: string; bucket?: string };

    if (key && bucket) {
      await deleteS3File({ bucket, key }).catch(() => {});
    }

    await sql`UPDATE users SET custom_image = NULL WHERE id = ${userId}`;
    cacheInvalidateUser(userId);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
