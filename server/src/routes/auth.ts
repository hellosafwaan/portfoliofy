import { Router } from 'express';
import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import { config } from '../config';
import { getUserById, getUsernameById } from '../services/dbActions';
import sql from '../db';

export interface SessionUser {
  id: string;
  email: string | null;
  name: string | null;
  image: string | null;
  pendingClaim?: true;
}

const PENDING_PREFIX = 'pending:';

passport.use(
  new GoogleStrategy(
    {
      clientID: config.GOOGLE_CLIENT_ID,
      clientSecret: config.GOOGLE_CLIENT_SECRET,
      callbackURL: `${config.SERVER_URL}/auth/google/callback`,
    },
    async (_accessToken, _refreshToken, profile, done) => {
      const googleUser: SessionUser = {
        id: profile.id,
        email: profile.emails?.[0]?.value ?? null,
        name: profile.displayName ?? null,
        image: profile.photos?.[0]?.value ?? null,
      };

      try {
        const existing = await getUserById(googleUser.id);
        if (existing) {
          done(null, googleUser);
        } else {
          done(null, { ...googleUser, pendingClaim: true });
        }
      } catch (err) {
        done(err as Error);
      }
    },
  ),
);

passport.serializeUser((user, done) => {
  const u = user as SessionUser;
  if (u.pendingClaim) {
    done(null, PENDING_PREFIX + JSON.stringify(u));
  } else {
    done(null, u.id);
  }
});

passport.deserializeUser(async (serialized: string, done) => {
  if (serialized.startsWith(PENDING_PREFIX)) {
    try {
      const user = JSON.parse(serialized.slice(PENDING_PREFIX.length)) as SessionUser;
      done(null, user);
    } catch (err) {
      done(err as Error);
    }
    return;
  }

  try {
    const [row] = await sql`
      SELECT id, email, name, image FROM users WHERE id = ${serialized}
    `;
    done(null, row ?? false);
  } catch (err) {
    done(err);
  }
});

import type { Router as ExpressRouter } from 'express';
const router: ExpressRouter = Router();

router.get(
  '/auth/google',
  passport.authenticate('google', { scope: ['profile', 'email'] }),
);

router.get(
  '/auth/google/callback',
  passport.authenticate('google', { failureRedirect: config.CLIENT_URL }),
  async (req, res) => {
    const user = req.user as SessionUser;
    if (user.pendingClaim) {
      res.redirect(`${config.CLIENT_URL}/claim`);
    } else {
      const username = await getUsernameById(user.id);
      res.redirect(`${config.CLIENT_URL}/${username}`);
    }
  },
);

router.post('/auth/logout', (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    req.session.destroy(() => {
      res.clearCookie('portfoliofy.sid');
      res.json({ ok: true });
    });
  });
});

router.get('/auth/me', (req, res) => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ user: null });
    return;
  }
  res.json({ user: req.user });
});

export default router;
