import { config } from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../../../.env") });

function parsePort(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

const openAiKey = (process.env.OPENAI_API_KEY ?? "").trim();

const textModel = process.env.OPENAI_TEXT_MODEL?.trim() || "gpt-5";

const REASONING_EFFORT_VALUES = ["none", "low", "medium", "high", "xhigh"] as const;
export type ReasoningEffort = (typeof REASONING_EFFORT_VALUES)[number];

function parseReasoningEffort(value: string | undefined): ReasoningEffort {
  const normalized = (value ?? "none").trim().toLowerCase();
  return REASONING_EFFORT_VALUES.includes(normalized as ReasoningEffort)
    ? (normalized as ReasoningEffort)
    : "none";
}

export const env = {
  OPENAI_API_KEY: openAiKey,
  OPENAI_TEXT_MODEL: textModel,
  OPENAI_CHAT_MODEL: process.env.OPENAI_CHAT_MODEL?.trim() || textModel,
  OPENAI_REALTIME_MODEL:
    process.env.OPENAI_REALTIME_MODEL?.trim() || "gpt-realtime",
  OPENAI_REASONING_EFFORT: parseReasoningEffort(process.env.OPENAI_REASONING_EFFORT),
  PORT: parsePort(process.env.PORT, 3001),
  hasOpenAI: openAiKey.length > 0,
} as const;
