import type { Subscription, User } from "@prisma/client";

// Augment Express' Request with the authenticated user and their subscription,
// populated by the `requireAuth` / `optionalAuth` middleware. Picked up via the
// server tsconfig `include` ("src/**/*").
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: User;
      subscription?: Subscription | null;
    }
  }
}

export {};
