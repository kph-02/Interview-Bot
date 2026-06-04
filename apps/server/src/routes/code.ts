import { Router } from "express";
import { CodeRunSchema } from "@interview-bot/shared";
import { runCode } from "../services/codeRunner.js";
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
