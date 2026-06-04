import { Router } from "express";
import type { CreateInterview } from "@interview-bot/shared";
import { SaveTemplateSchema } from "@interview-bot/shared";
import { prisma } from "../db.js";
import { env } from "../env.js";
import { requireAuth } from "../middleware/auth.js";
import { generateInterview } from "../services/aiService.js";
import {
  parseInterviewRow,
  parseTemplateRow,
} from "../utils/interviewMapper.js";
import { validateBody } from "../utils/validate.js";

export const templatesRouter = Router();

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

// Save the current interview config as a reusable "type".
templatesRouter.post(
  "/",
  requireAuth,
  validateBody(SaveTemplateSchema),
  async (req, res, next) => {
    try {
      const input = req.body;
      const row = await prisma.interviewTemplate.create({
        data: {
          userId: req.user!.id,
          name: input.name,
          title: input.title,
          company: input.company,
          role: input.role,
          level: input.level,
          description: input.description,
          durationMinutes: input.durationMinutes,
          focusAreas: JSON.stringify(input.focusAreas),
          evaluationCategories: JSON.stringify(input.evaluationCategories),
        },
      });
      res.status(201).json({ template: parseTemplateRow(row) });
    } catch (err) {
      next(err);
    }
  },
);

// List all saved interview types (newest first).
templatesRouter.get("/", requireAuth, async (req, res, next) => {
  try {
    const rows = await prisma.interviewTemplate.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: "desc" },
    });
    res.json({ templates: rows.map(parseTemplateRow) });
  } catch (err) {
    next(err);
  }
});

// "Repeat" a saved type: generate a fresh interview from the stored config.
// Register before DELETE /:id so the literal "/start" segment is not shadowed.
templatesRouter.post("/:id/start", requireAuth, async (req, res, next) => {
  try {
    const tpl = await prisma.interviewTemplate.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
    });
    if (!tpl) {
      res.status(404).json({ error: "Interview type not found" });
      return;
    }

    const userId = req.user!.id;
    const allowed = await enforceFreeTierQuota(userId, req.subscription?.plan);
    if (!allowed) {
      res.status(402).json({
        error: "Monthly free interview limit reached.",
        code: "QUOTA_EXCEEDED",
      });
      return;
    }

    const input: CreateInterview = {
      title: tpl.title,
      company: tpl.company,
      role: tpl.role,
      level: tpl.level as CreateInterview["level"],
      description: tpl.description,
      durationMinutes: tpl.durationMinutes,
      focusAreas: JSON.parse(tpl.focusAreas) as string[],
      evaluationCategories: JSON.parse(tpl.evaluationCategories) as string[],
    };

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
});

templatesRouter.delete("/:id", requireAuth, async (req, res, next) => {
  try {
    const tpl = await prisma.interviewTemplate.findFirst({
      where: { id: req.params.id, userId: req.user!.id },
    });
    if (!tpl) {
      res.status(404).json({ error: "Interview type not found" });
      return;
    }

    await prisma.interviewTemplate.delete({ where: { id: tpl.id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
