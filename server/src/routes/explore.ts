import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { getExploreUsers } from '../services/dbActions';

const exploreLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

import type { Router as ExpressRouter } from 'express';
const router: ExpressRouter = Router();

router.get('/explore', exploreLimiter, async (req, res, next) => {
  try {
    const { q, sort, cursor } = req.query as {
      q?: string;
      sort?: string;
      cursor?: string;
    };

    const result = await getExploreUsers({
      search: q ?? '',
      sort: sort ?? 'activity',
      cursor: cursor ?? undefined,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
