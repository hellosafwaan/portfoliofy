import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import session from 'express-session';
import passport from 'passport';
import connectPgSimple from 'connect-pg-simple';
import { config } from './config';
import { customDomainMiddleware } from './middleware/customDomain';
import { errorHandler } from './middleware/errorHandler';

import authRouter from './routes/auth';
import resumeRouter from './routes/resume';
import userRouter from './routes/user';
import avatarRouter from './routes/avatar';
import usernameRouter from './routes/username';
import checkUsernameRouter from './routes/checkUsername';
import domainRouter from './routes/domain';
import exploreRouter from './routes/explore';
import uploadRouter from './routes/upload';
import claimRouter from './routes/claim';
import portfolioRouter from './routes/portfolio';
import ogRouter from './routes/og';

const PgStore = connectPgSimple(session);

export function createApp(): express.Application {
  const app = express();

  app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  app.use(
    cors({
      origin: config.CLIENT_URL,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '2mb' }));
  app.use(customDomainMiddleware);

  app.use(
    session({
      store: new PgStore({ conString: config.DATABASE_URL, createTableIfMissing: false }),
      secret: config.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      name: 'portfoliofy.sid',
      cookie: {
        httpOnly: true,
        secure: config.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 30 * 24 * 60 * 60 * 1000,
      },
    }),
  );

  app.use(passport.initialize());
  app.use(passport.session());

  app.get('/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.use(authRouter);
  app.use('/api', resumeRouter);
  app.use('/api', userRouter);
  app.use('/api', avatarRouter);
  app.use('/api', usernameRouter);
  app.use('/api', checkUsernameRouter);
  app.use('/api', domainRouter);
  app.use('/api', exploreRouter);
  app.use('/api', uploadRouter);
  app.use('/api', claimRouter);
  app.use('/api', portfolioRouter);
  app.use(ogRouter);

  app.use(errorHandler);

  return app;
}
