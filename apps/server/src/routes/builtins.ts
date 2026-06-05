import { Router } from "express";
import { getBuiltin, NOTION_BUILTINS } from "../notion/builtins.js";
import { prisma } from "../db.js";
import { parseInterviewRow } from "../utils/interviewMapper.js";

export const builtinsRouter = Router();

builtinsRouter.get("/", (_req, res) => {
  res.json({
    builtins: NOTION_BUILTINS.map((b) => ({
      key: b.key,
      title: b.title,
      format: b.format,
      company: b.company,
      role: b.role,
      level: b.level,
      durationMinutes: b.durationMinutes,
      blurb: b.blurb,
    })),
  });
});

builtinsRouter.post("/:key/start", async (req, res, next) => {
  try {
    const b = getBuiltin(req.params.key);
    if (!b) {
      res.status(404).json({ error: "Built-in interview not found" });
      return;
    }
    const row = await prisma.interview.create({
      data: {
        title: b.title,
        company: b.company,
        role: b.role,
        level: b.level,
        description: b.description,
        durationMinutes: b.durationMinutes,
        focusAreas: JSON.stringify(b.focusAreas),
        evaluationCategories: JSON.stringify(b.evaluationCategories),
        interviewPlan: JSON.stringify(b.interviewPlan),
        codingChallenge: JSON.stringify(b.codingChallenge),
        format: b.format,
        workspace: JSON.stringify(b.workspace),
        interviewerBrief: b.interviewerBrief,
      },
    });
    res.status(201).json({ interview: parseInterviewRow(row) });
  } catch (err) {
    next(err);
  }
});
