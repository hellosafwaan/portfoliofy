import { Router } from 'express';
import { checkUsernameAvailability } from '../services/dbActions';

import type { Router as ExpressRouter } from 'express';
const router: ExpressRouter = Router();

router.get('/check-username', async (req, res, next) => {
  try {
    const { username } = req.query as { username?: string };

    if (!username) {
      res.status(400).json({ error: 'username query param is required' });
      return;
    }

    const result = await checkUsernameAvailability(username.toLowerCase().trim());
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
