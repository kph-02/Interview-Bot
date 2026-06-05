import { Router } from "express";
import { CodeRunSchema, RunWorkspaceSchema } from "@interview-bot/shared";
import { runCode, runWorkspace } from "../services/codeRunner.js";
import { validateBody } from "../utils/validate.js";

export const codeRouter = Router();

codeRouter.post("/run", validateBody(CodeRunSchema), async (req, res, next) => {
  try {
    const { language, code } = req.body;
    const result = await runCode(language, code);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

codeRouter.post(
  "/run-workspace",
  validateBody(RunWorkspaceSchema),
  async (req, res, next) => {
    try {
      const result = await runWorkspace(req.body);
      res.json(result);
    } catch (err) {
      next(err);
    }
  },
);
