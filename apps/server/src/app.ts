import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { env } from "./env.js";
import { authLimiter, globalLimiter } from "./middleware/rateLimit.js";
import { authRouter } from "./routes/auth.js";
import { billingRouter } from "./routes/billing.js";
import { codeRouter } from "./routes/code.js";
import { healthRouter } from "./routes/health.js";
import { interviewsRouter } from "./routes/interviews.js";
import { realtimeRouter } from "./routes/realtime.js";
import { templatesRouter } from "./routes/templates.js";

export function createApp(): express.Express {
  const app = express();

  // Behind Vercel / reverse proxies — required for correct client IPs
  // (rate limiting) and secure cookie handling.
  app.set("trust proxy", 1);

  app.use(helmet());

  app.use(
    cors({
      origin: env.CORS_ORIGINS,
      credentials: true,
    }),
  );

  app.use(cookieParser());

  app.use(
    pinoHttp({
      redact: {
        paths: [
          "req.headers.authorization",
          "req.headers.cookie",
          "res.headers['set-cookie']",
        ],
        remove: true,
      },
    }),
  );

  // IMPORTANT: the Stripe webhook handler needs the RAW request body to verify
  // the signature. We mount express.raw ONLY for the webhook path BEFORE the
  // global JSON parser. The billing router (added in the backend phase) reads
  // `req.body` as a Buffer on this exact route.
  app.use("/api/billing/webhook", express.raw({ type: "application/json" }));

  app.use(express.json({ limit: "2mb" }));

  // Global rate limiter for all API traffic. A stricter `authLimiter` is
  // exported from ./middleware/rateLimit.ts for use on auth routes.
  app.use(globalLimiter);

  app.use("/api", healthRouter);
  app.use("/api/interviews", interviewsRouter);
  app.use("/api/templates", templatesRouter);
  app.use("/api/code", codeRouter);
  app.use("/api/realtime", realtimeRouter);

  app.use("/api/auth", authLimiter, authRouter);
  app.use("/api/billing", billingRouter);

  // 404 handler for unmatched API routes.
  app.use("/api", (_req: Request, res: Response) => {
    res.status(404).json({ error: "Not found" });
  });

  // Centralized error handler. In production we return a generic message to
  // avoid leaking internals; in dev we surface the real error message.
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    const status =
      (err as { status?: number; statusCode?: number }).status ??
      (err as { status?: number; statusCode?: number }).statusCode ??
      500;

    if (req.log) {
      req.log.error(err);
    } else {
      console.error(err);
    }

    const isProduction = env.NODE_ENV === "production";
    const message =
      isProduction || !(err instanceof Error)
        ? "Internal server error"
        : err.message;

    res.status(status).json({ error: message });
  });

  return app;
}
