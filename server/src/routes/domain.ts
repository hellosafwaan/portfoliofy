import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import {
  getCustomDomainByUserId,
  setCustomDomain,
  removeCustomDomain,
} from '../services/dbActions';
import { cacheInvalidateUser } from '../cache';
import type { SessionUser } from './auth';
import { config } from '../config';

import type { Router as ExpressRouter } from 'express';
const router: ExpressRouter = Router();

router.get('/domain', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as SessionUser).id;
    const domain = await getCustomDomainByUserId(userId);

    const serverIp = new URL(config.SERVER_URL).hostname;
    res.json({
      domain,
      dnsInstructions: domain
        ? { type: 'A', value: serverIp, note: 'Point your domain DNS A record to this IP' }
        : null,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/domain', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as SessionUser).id;
    const { domain } = req.body as { domain: string };

    if (!domain || typeof domain !== 'string') {
      res.status(400).json({ error: 'domain is required' });
      return;
    }

    const cleaned = domain.toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
    const ok = await setCustomDomain(userId, cleaned);

    if (!ok) {
      res.status(400).json({ error: 'Failed to set domain' });
      return;
    }

    cacheInvalidateUser(userId);
    const serverIp = new URL(config.SERVER_URL).hostname;
    res.json({
      domain: cleaned,
      dnsInstructions: {
        type: 'A',
        value: serverIp,
        note: 'Point your domain DNS A record to this IP',
      },
    });
  } catch (err) {
    next(err);
  }
});

router.delete('/domain', requireAuth, async (req, res, next) => {
  try {
    const userId = (req.user as SessionUser).id;
    await removeCustomDomain(userId);
    cacheInvalidateUser(userId);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export default router;
