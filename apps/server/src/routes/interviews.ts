import { Router } from "express";
import {
  ChatRequestSchema,
  CreateInterviewSchema,
  FinishRequestSchema,
} from "@interview-bot/shared";
import { prisma } from "../db.js";
import {
  generateInterview,
  generateReview,
  interviewerReply,
} from "../services/aiService.js";
import { getInterviewBrief, parseInterviewRow, parseSessionReview } from "../utils/interviewMapper.js";
import { validateBody } from "../utils/validate.js";

export const interviewsRouter = Router();

interviewsRouter.post(
  "/create",
  validateBody(CreateInterviewSchema),
  async (req, res, next) => {
    try {
      const input = req.body;
      const { interviewPlan, codingChallenge } = await generateInterview(input);

      const row = await prisma.interview.create({
        data: {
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

interviewsRouter.get("/:id", async (req, res, next) => {
  try {
    const row = await prisma.interview.findUnique({
      where: { id: req.params.id },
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
  validateBody(ChatRequestSchema),
  async (req, res, next) => {
    try {
      const row = await prisma.interview.findUnique({
        where: { id: req.params.id },
      });
      if (!row) {
        res.status(404).json({ error: "Interview not found" });
        return;
      }

      const interview = parseInterviewRow(row);
      const { messages } = req.body;
      const content = await interviewerReply(interview, messages, getInterviewBrief(row));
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
  validateBody(FinishRequestSchema),
  async (req, res, next) => {
    try {
      const row = await prisma.interview.findUnique({
        where: { id: req.params.id },
      });
      if (!row) {
        res.status(404).json({ error: "Interview not found" });
        return;
      }

      const interview = parseInterviewRow(row);
      const { transcript, code, language } = req.body;
      const review = await generateReview(interview, transcript, code, language, getInterviewBrief(row));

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
