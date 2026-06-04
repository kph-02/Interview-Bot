import type { Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { Subscription, User } from "@prisma/client";
import type { AuthUser } from "@interview-bot/shared";
import { env } from "../env.js";

const BCRYPT_ROUNDS = 12;
const COOKIE_NAME = "token";
const TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

export interface TokenPayload {
  sub: string;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

export async function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash);
}

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, {
    expiresIn: TOKEN_TTL_SECONDS,
  });
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET);
    if (typeof decoded === "string" || typeof decoded.sub !== "string") {
      return null;
    }
    return { sub: decoded.sub };
  } catch {
    return null;
  }
}

const cookieBaseOptions = () =>
  ({
    httpOnly: true,
    sameSite: "lax" as const,
    secure: env.NODE_ENV === "production",
    path: "/",
  }) as const;

export function setAuthCookie(res: Response, token: string): void {
  res.cookie(COOKIE_NAME, token, {
    ...cookieBaseOptions(),
    maxAge: TOKEN_TTL_SECONDS * 1000,
  });
}

export function clearAuthCookie(res: Response): void {
  res.clearCookie(COOKIE_NAME, cookieBaseOptions());
}

export const AUTH_COOKIE_NAME = COOKIE_NAME;

/**
 * Maps a User (+ its optional Subscription) into the public AuthUser shape
 * consumed by the web client. `plan`/`subscriptionStatus` fall back to the
 * free/inactive defaults when no subscription row exists yet.
 */
export function toAuthUser(
  user: Pick<User, "id" | "email" | "name">,
  subscription: Pick<Subscription, "plan" | "status"> | null | undefined,
): AuthUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name ?? null,
    plan: subscription?.plan ?? "free",
    subscriptionStatus: subscription?.status ?? "inactive",
  };
}
