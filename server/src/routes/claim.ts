import { Router } from 'express';
import { requireAuth } from '../middleware/auth';
import { createUsernameLookup, storeResume } from '../services/dbActions';
import type { SessionUser } from './auth';

import type { Router as ExpressRouter } from 'express';
const router: ExpressRouter = Router();

router.post('/claim', requireAuth, async (req, res, next) => {
  try {
    const pendingUser = req.user as SessionUser;
    const { username, displayName } = req.body as {
      username: string;
      displayName: string;
    };

    if (!username || !displayName) {
      res.status(400).json({ error: 'username and displayName are required' });
      return;
    }

    const claimed = await createUsernameLookup({
      userId: pendingUser.id,
      username: username.toLowerCase().trim(),
      email: pendingUser.email,
      name: pendingUser.name,
      image: pendingUser.image,
    });

    if (!claimed) {
      res.status(400).json({ error: 'Username already taken or invalid' });
      return;
    }

    await storeResume(pendingUser.id, {
      status: 'live',
      file: null,
      fileContent: null,
      resumeData: {
        header: {
          name: displayName,
          shortAbout: '',
          skills: [],
        },
        summary: '',
        workExperience: [],
        education: [],
        projects: [],
        sideProjects: [],
        speaking: [],
        features: [],
        volunteering: [],
        contacts: [],
        sectionOrder: [
          'work', 'side_projects', 'speaking', 'features',
          'volunteering', 'projects', 'skills', 'education', 'contact', 'awards',
        ],
        design: { typography: 'sans', theme: 'default' },
      },
    });

    // Swap the pending session for a real authenticated session
    const realUser: SessionUser = {
      id: pendingUser.id,
      email: pendingUser.email,
      name: pendingUser.name,
      image: pendingUser.image,
    };

    req.login(realUser, (err) => {
      if (err) return next(err);
      res.json({ ok: true, username: username.toLowerCase().trim() });
    });
  } catch (err) {
    next(err);
  }
});

export default router;
