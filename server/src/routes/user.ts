import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { deleteUser, getUsernameById } from '../services/dbActions';
import { deleteS3File } from '../services/deleteS3';
import { getResume } from '../services/dbActions';
import { cacheInvalidateUser, cacheInvalidateUsername } from '../cache';
import sql from '../db';
import type { SessionUser } from './auth';

import type { Router as ExpressRouter } from 'express';
const router: ExpressRouter = Router();

router.put('/user/status', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as SessionUser).id;
    const { status_emoji, status_text } = req.body as {
      status_emoji?: string | null;
      status_text?: string | null;
    };

    await sql`
      UPDATE users
      SET
        status_emoji = ${status_emoji || null},
        status_text = ${status_text || null},
        status_updated_at = ${status_text ? new Date().toISOString() : null}
      WHERE id = ${userId}
    `;

    cacheInvalidateUser(userId);

    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.delete('/user', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as SessionUser).id;

    const [resume, username] = await Promise.all([
      getResume(userId),
      getUsernameById(userId),
    ]);

    if (resume?.file?.bucket && resume.file.key) {
      await deleteS3File({ bucket: resume.file.bucket, key: resume.file.key }).catch(() => {});
    }

    await deleteUser({ userId });

    if (username) cacheInvalidateUsername(username);
    cacheInvalidateUser(userId);

    req.logout((err) => {
      if (err) return next(err);
      req.session.destroy(() => res.json({ ok: true }));
    });
  } catch (err) {
    next(err);
  }
});

export default router;
