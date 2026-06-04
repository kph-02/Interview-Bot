import { Router } from "express";
import {
  ChatRequestSchema,
  CreateInterviewSchema,
  FinishRequestSchema,
} from "@interview-bot/shared";
import { prisma } from "../db.js";
import { env } from "../env.js";
import { requireAuth } from "../middleware/auth.js";
import {
  generateInterview,
  generateReview,
  interviewerReply,
} from "../services/aiService.js";
import { parseInterviewRow, parseSessionReview } from "../utils/interviewMapper.js";
import { validateBody } from "../utils/validate.js";

export const interviewsRouter = Router();

function startOfCurrentMonth(): Date {
  const d = new Date();
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

async function enforceFreeTierQuota(userId: string, plan: string | undefined): Promise<boolean> {
  if (plan === "pro") return true;

  const count = await prisma.interview.count({
    where: {
      userId,
      createdAt: { gte: startOfCurrentMonth() },
    },
  });

  return count < env.FREE_TIER_MONTHLY_INTERVIEWS;
}

interviewsRouter.post(
  "/create",
  requireAuth,
  validateBody(CreateInterviewSchema),
  async (req, res, next) => {
    try {
      const userId = req.user!.id;
      const allowed = await enforceFreeTierQuota(userId, req.subscription?.plan);
      if (!allowed) {
        res.status(402).json({
          error: "Monthly free interview limit reached.",
          code: "QUOTA_EXCEEDED",
        });
        return;
      }

      const input = req.body;
      const { interviewPlan, codingChallenge } = await generateInterview(input);

      const row = await prisma.interview.create({
        data: {
          userId,
          title: input.title,
          company: input.company,
          role: input.role,
          level: input.level,
          description: input.description,
          durationMinutes: input.durationMinutes,
          focusAreas: JSON.stringify(input.focusAreas),
          evaluationCategories: JSON.stringify(input.evaluationCategories),
          interviewPlan: JSON.stringify(interviewPlan),
          codingChallenge: JSON.stringify(codingChallenge),
        },
      });

      res.status(201).json({ interview: parseInterviewRow(row) });
    } catch (err) {
      next(err);
    }
  },
);

interviewsRouter.get("/:id", requireAuth, async (req, res, next) => {
  try {
    const row = await prisma.interview.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
      include: {
        sessions: {
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
    });

    if (!row) {
      res.status(404).json({ error: "Interview not found" });
      return;
    }

    const { sessions, ...interviewRow } = row;
    const session = sessions[0] ? parseSessionReview(sessions[0]) : null;

    res.json({
      interview: parseInterviewRow(interviewRow),
      session,
    });
  } catch (err) {
    next(err);
  }
});

interviewsRouter.post(
  "/:id/chat",
  requireAuth,
  validateBody(ChatRequestSchema),
  async (req, res, next) => {
    try {
      const row = await prisma.interview.findFirst({
        where: { id: req.params.id, userId: req.user!.id },
      });
      if (!row) {
        res.status(404).json({ error: "Interview not found" });
        return;
      }

      const interview = parseInterviewRow(row);
      const { messages } = req.body;
      const content = await interviewerReply(interview, messages);
      const reply = {
        role: "interviewer" as const,
        content,
        ts: Date.now(),
      };

      res.json({ reply, messages: [...messages, reply] });
    } catch (err) {
      next(err);
    }
  },
);

interviewsRouter.post(
  "/:id/finish",
  requireAuth,
  validateBody(FinishRequestSchema),
  async (req, res, next) => {
    try {
      const row = await prisma.interview.findFirst({
        where: { id: req.params.id, userId: req.user!.id },
      });
      if (!row) {
        res.status(404).json({ error: "Interview not found" });
        return;
      }

      const interview = parseInterviewRow(row);
      const { transcript, code, language } = req.body;
      const review = await generateReview(interview, transcript, code, language);

      const session = await prisma.interviewSession.create({
        data: {
          interviewId: row.id,
          transcript: JSON.stringify(transcript),
          codeSubmission: code,
          review: JSON.stringify(review),
          completedAt: new Date(),
        },
      });

      res.json({ sessionId: session.id, review });
    } catch (err) {
      next(err);
    }
  },
);
