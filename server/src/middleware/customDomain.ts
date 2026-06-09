import type { Request, Response, NextFunction } from 'express';
import sql from '../db';

declare global {
  namespace Express {
    interface Request {
      customDomainUsername?: string;
    }
  }
}

export async function customDomainMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  const host = (req.headers.host ?? '').split(':')[0];
  const isMainDomain = host === 'portfoliofy.me' || host === 'www.portfoliofy.me';
  const isLocal = host.includes('localhost') || host.includes('127.0.0.1');

  if (isMainDomain || isLocal) {
    next();
    return;
  }

  try {
    const [row] = await sql`SELECT username FROM users WHERE custom_domain = ${host}`;
    if (row?.username) {
      req.customDomainUsername = row.username as string;
    }
  } catch {
    // Non-fatal — fall through to normal routing
  }

  next();
}
