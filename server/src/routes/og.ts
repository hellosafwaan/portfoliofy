import { Router } from 'express';
import { getUserIdByUsername, getResume, getUserProfile } from '../services/dbActions';
import { generateOgImage } from '../services/ogImage';
import { cacheGet, cacheSet } from '../cache';

import type { Router as ExpressRouter } from 'express';
const router: ExpressRouter = Router();

router.get('/og/:username', async (req, res, next) => {
  try {
    const { username } = req.params;
    const cacheKey = `og:${username}`;

    const cached = cacheGet<Buffer>(cacheKey);
    if (cached) {
      res.setHeader('Content-Type', 'image/png');
      res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=3600');
      res.send(cached);
      return;
    }

    const userId = await getUserIdByUsername(username);
    if (!userId) {
      res.status(404).send('Not found');
      return;
    }

    const [resume, userProfile] = await Promise.all([
      getResume(userId),
      getUserProfile(userId),
    ]);

    const name = resume?.resumeData?.header?.name ?? username;
    const role = resume?.resumeData?.header?.shortAbout ?? '';
    const location = resume?.resumeData?.header?.location ?? '';
    const profileImageUrl =
      userProfile?.customImage ?? userProfile?.image ?? '';

    const png = await generateOgImage({ name, role, location, profileImageUrl });

    cacheSet(cacheKey, png);

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=3600');
    res.send(png);
  } catch (err) {
    next(err);
  }
});

export default router;
