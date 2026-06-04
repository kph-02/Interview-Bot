import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db.js";
import { env } from "../env.js";
import { requireAuth } from "../middleware/auth.js";
import { buildRealtimeInterviewerInstructions } from "../services/aiService.js";
import { parseInterviewRow } from "../utils/interviewMapper.js";
import { validateBody } from "../utils/validate.js";

export const realtimeRouter = Router();

const RealtimeSessionBodySchema = z.object({
  interviewId: z.string().min(1),
});

realtimeRouter.post(
  "/session",
  requireAuth,
  validateBody(RealtimeSessionBodySchema),
  async (req, res, next) => {
    try {
      if (req.subscription?.plan !== "pro") {
        res.status(402).json({
          error: "Voice interviews are a Pro feature.",
          code: "UPGRADE_REQUIRED",
        });
        return;
      }

      if (!env.hasOpenAI) {
        res.status(400).json({ error: "OPENAI_API_KEY not configured" });
        return;
      }

      const row = await prisma.interview.findFirst({
        where: { id: req.body.interviewId, userId: req.user!.id },
      });
      if (!row) {
        res.status(404).json({ error: "Interview not found" });
        return;
      }

      const interview = parseInterviewRow(row);
      const instructions = buildRealtimeInterviewerInstructions(interview);
      const model = env.OPENAI_REALTIME_MODEL;

      const fetchRes = await fetch("https://api.openai.com/v1/realtime/client_secrets", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env.OPENAI_API_KEY}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          expires_after: { anchor: "created_at", seconds: 600 },
          session: { type: "realtime", model, instructions },
        }),
      });

      if (!fetchRes.ok) {
        const body = await fetchRes.text();
        next(
          new Error(`OpenAI client_secrets failed (${fetchRes.status}): ${body}`),
        );
        return;
      }

      const data = (await fetchRes.json()) as Record<string, unknown>;
      const clientSecret =
        typeof data.value === "string"
          ? data.value
          : (data.client_secret as { value?: string } | undefined)?.value;

      if (!clientSecret) {
        next(new Error("OpenAI client_secrets response missing ephemeral key"));
        return;
      }

      const expiresAt =
        typeof data.expires_at === "number" ? data.expires_at : undefined;
      if (expiresAt === undefined) {
        next(new Error("OpenAI client_secrets response missing expires_at"));
        return;
      }

      const sessionId = typeof data.id === "string" ? data.id : undefined;

      res.json({
        clientSecret,
        model,
        expiresAt,
        ...(sessionId ? { sessionId } : {}),
      });
    } catch (err) {
      next(err);
    }
  },
);
