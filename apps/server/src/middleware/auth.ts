import type { NextFunction, Request, Response } from "express";
import { prisma } from "../db.js";
import { AUTH_COOKIE_NAME, verifyToken } from "../services/auth.js";

function extractToken(req: Request): string | null {
  const cookieToken = (req.cookies as Record<string, string> | undefined)?.[
    AUTH_COOKIE_NAME
  ];
  if (cookieToken) return cookieToken;

  const header = req.headers.authorization;
  if (header && header.startsWith("Bearer ")) {
    return header.slice("Bearer ".length).trim();
  }
  return null;
}

/**
 * Loads the user + subscription for a valid token and attaches them to the
 * request. Returns null when there is no valid token or the user no longer
 * exists, leaving `req.user`/`req.subscription` untouched.
 */
async function loadUser(req: Request): Promise<boolean> {
  const token = extractToken(req);
  if (!token) return false;

  const payload = verifyToken(token);
  if (!payload) return false;

  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    include: { subscription: true },
  });
  if (!user) return false;

  const { subscription, ...userRecord } = user;
  req.user = userRecord;
  req.subscription = subscription;
  return true;
}

export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const ok = await loadUser(req);
    if (!ok) {
      res.status(401).json({ error: "Unauthenticated" });
      return;
    }
    next();
  } catch (err) {
    next(err);
  }
}

export async function optionalAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    await loadUser(req);
    next();
  } catch (err) {
    next(err);
  }
}
