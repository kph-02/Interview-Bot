import { Router } from "express";
import { LoginSchema, SignupSchema } from "@interview-bot/shared";
import { prisma } from "../db.js";
import { requireAuth } from "../middleware/auth.js";
import {
  clearAuthCookie,
  hashPassword,
  setAuthCookie,
  signToken,
  toAuthUser,
  verifyPassword,
} from "../services/auth.js";
import { validateBody } from "../utils/validate.js";

export const authRouter = Router();

authRouter.post(
  "/signup",
  validateBody(SignupSchema),
  async (req, res, next) => {
    try {
      const input = req.body;

      const existing = await prisma.user.findUnique({
        where: { email: input.email },
      });
      if (existing) {
        res.status(409).json({ error: "Email already in use" });
        return;
      }

      const passwordHash = await hashPassword(input.password);
      const user = await prisma.user.create({
        data: {
          email: input.email,
          passwordHash,
          name: input.name,
          subscription: {
            create: {
              plan: "free",
              status: "inactive",
            },
          },
        },
        include: { subscription: true },
      });

      const token = signToken(user.id);
      setAuthCookie(res, token);
      res.status(201).json({ user: toAuthUser(user, user.subscription) });
    } catch (err) {
      next(err);
    }
  },
);

authRouter.post(
  "/login",
  validateBody(LoginSchema),
  async (req, res, next) => {
    try {
      const input = req.body;

      const user = await prisma.user.findUnique({
        where: { email: input.email },
        include: { subscription: true },
      });

      if (!user || !(await verifyPassword(input.password, user.passwordHash))) {
        res.status(401).json({ error: "Invalid email or password" });
        return;
      }

      const token = signToken(user.id);
      setAuthCookie(res, token);
      res.json({ user: toAuthUser(user, user.subscription) });
    } catch (err) {
      next(err);
    }
  },
);

authRouter.post("/logout", (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

authRouter.get("/me", requireAuth, (req, res) => {
  res.json({ user: toAuthUser(req.user!, req.subscription) });
});
