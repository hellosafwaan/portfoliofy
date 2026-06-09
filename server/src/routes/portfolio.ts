import { Router } from 'express';
import { getUserIdByUsername, getResume, getUserProfile } from '../services/dbActions';
import { cacheGet, cacheSet } from '../cache';
import type { SessionUser } from './auth';
import type { PortfolioData } from '@portfoliofy/shared';

import type { Router as ExpressRouter } from 'express';
const router: ExpressRouter = Router();

router.get('/portfolio/:username', async (req, res, next) => {
  try {
    const { username } = req.params;
    const cacheKey = `portfolio:${username}`;

    const cached = cacheGet<PortfolioData>(cacheKey);
    if (cached) {
      const viewerId = req.isAuthenticated() ? (req.user as SessionUser).id : null;
      const isOwner = viewerId ? cached.userProfile?.id === viewerId : false;
      res.json({ ...cached, isOwner });
      return;
    }

    const userId = await getUserIdByUsername(username);
    if (!userId) {
      res.json({ resume: null, userProfile: null, isOwner: false });
      return;
    }

    const [resume, userProfile] = await Promise.all([
      getResume(userId),
      getUserProfile(userId),
    ]);

    const data: PortfolioData = {
      resume: resume ?? null,
      userProfile: userProfile ?? null,
      isOwner: false,
    };

    cacheSet(cacheKey, data);

    const viewerId = req.isAuthenticated() ? (req.user as SessionUser).id : null;
    const isOwner = viewerId === userId;

    res.json({ ...data, isOwner });
  } catch (err) {
    next(err);
  }
});

export default router;
