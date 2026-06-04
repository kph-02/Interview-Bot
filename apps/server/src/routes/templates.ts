import { Router } from "express";
import type { CreateInterview } from "@interview-bot/shared";
import { SaveTemplateSchema } from "@interview-bot/shared";
import { prisma } from "../db.js";
import { generateInterview } from "../services/aiService.js";
import {
  parseInterviewRow,
  parseTemplateRow,
} from "../utils/interviewMapper.js";
import { validateBody } from "../utils/validate.js";

export const templatesRouter = Router();

// Save the current interview config as a reusable "type".
templatesRouter.post("/", validateBody(SaveTemplateSchema), async (req, res, next) => {
  try {
    const input = req.body;
    const row = await prisma.interviewTemplate.create({
      data: {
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
});

// List all saved interview types (newest first).
templatesRouter.get("/", async (_req, res, next) => {
  try {
    const rows = await prisma.interviewTemplate.findMany({
      orderBy: { createdAt: "desc" },
    });
    res.json({ templates: rows.map(parseTemplateRow) });
  } catch (err) {
    next(err);
  }
});

// "Repeat" a saved type: generate a fresh interview from the stored config.
// Register before DELETE /:id so the literal "/start" segment is not shadowed.
templatesRouter.post("/:id/start", async (req, res, next) => {
  try {
    const tpl = await prisma.interviewTemplate.findUnique({
      where: { id: req.params.id },
    });
    if (!tpl) {
      res.status(404).json({ error: "Interview type not found" });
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

templatesRouter.delete("/:id", async (req, res, next) => {
  try {
    await prisma.interviewTemplate.delete({ where: { id: req.params.id } });
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});
