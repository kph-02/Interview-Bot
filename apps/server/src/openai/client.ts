import OpenAI from "openai";
import { env } from "../env.js";

export const openai: OpenAI | null = env.hasOpenAI
  ? new OpenAI({ apiKey: env.OPENAI_API_KEY, timeout: 90_000 })
  : null;
