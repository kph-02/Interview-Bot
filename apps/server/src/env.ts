import { config } from "dotenv";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, "../../../.env") });

const REASONING_EFFORT_VALUES = ["none", "low", "medium", "high", "xhigh"] as const;
export type ReasoningEffort = (typeof REASONING_EFFORT_VALUES)[number];

function parseReasoningEffort(value: string | undefined): ReasoningEffort {
  const normalized = (value ?? "none").trim().toLowerCase();
  return REASONING_EFFORT_VALUES.includes(normalized as ReasoningEffort)
    ? (normalized as ReasoningEffort)
    : "none";
}

const DEV_JWT_SECRET = "dev-only-insecure-jwt-secret-change-me";

// Schema describing the raw process.env values we care about. Everything is
// optional at this layer so we can produce friendly aggregated errors below
// rather than relying on zod's default messages.
const EnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(3001),

  OPENAI_API_KEY: z.string().optional(),
  OPENAI_TEXT_MODEL: z.string().optional(),
  OPENAI_CHAT_MODEL: z.string().optional(),
  OPENAI_REALTIME_MODEL: z.string().optional(),
  OPENAI_REASONING_EFFORT: z.string().optional(),

  DATABASE_URL: z.string().optional(),
  DIRECT_URL: z.string().optional(),

  JWT_SECRET: z.string().optional(),

  CORS_ORIGINS: z.string().optional(),
  APP_URL: z.string().optional(),

  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_PRICE_PRO_MONTHLY: z.string().optional(),
  STRIPE_PRICE_PRO_YEARLY: z.string().optional(),

  CODE_EXECUTION_PROVIDER: z
    .enum(["local", "vercel-sandbox", "disabled"])
    .default("local"),

  FREE_TIER_MONTHLY_INTERVIEWS: z.coerce.number().int().nonnegative().default(3),
});

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  // Malformed values (e.g. a non-numeric PORT). Always fatal regardless of env.
  const issues = parsed.error.issues
    .map((i) => `  - ${i.path.join(".") || "(root)"}: ${i.message}`)
    .join("\n");
  throw new Error(`Invalid environment variables:\n${issues}`);
}

const raw = parsed.data;
const isProduction = raw.NODE_ENV === "production";

const openAiKey = (raw.OPENAI_API_KEY ?? "").trim();
const textModel = raw.OPENAI_TEXT_MODEL?.trim() || "gpt-5";

function parseCorsOrigins(value: string | undefined): string[] {
  const fromEnv = (value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return fromEnv.length > 0 ? fromEnv : ["http://localhost:5173"];
}

const jwtSecret = raw.JWT_SECRET?.trim() || "";
const databaseUrl = raw.DATABASE_URL?.trim() || "";

// Required-in-production checks. We aggregate so a misconfigured deploy reports
// every missing variable at once instead of failing one at a time.
const missingInProduction: string[] = [];
if (!jwtSecret) missingInProduction.push("JWT_SECRET");
if (!databaseUrl) missingInProduction.push("DATABASE_URL");

if (isProduction && missingInProduction.length > 0) {
  throw new Error(
    `Missing required environment variables in production:\n` +
      missingInProduction.map((v) => `  - ${v}`).join("\n"),
  );
}

if (!isProduction && missingInProduction.length > 0) {
  console.warn(
    `[env] Missing recommended environment variables (using dev fallbacks): ${missingInProduction.join(", ")}`,
  );
}

const stripeSecretKey = raw.STRIPE_SECRET_KEY?.trim() || "";

export const env = {
  NODE_ENV: raw.NODE_ENV,
  PORT: raw.PORT,

  OPENAI_API_KEY: openAiKey,
  OPENAI_TEXT_MODEL: textModel,
  OPENAI_CHAT_MODEL: raw.OPENAI_CHAT_MODEL?.trim() || textModel,
  OPENAI_REALTIME_MODEL: raw.OPENAI_REALTIME_MODEL?.trim() || "gpt-realtime",
  OPENAI_REASONING_EFFORT: parseReasoningEffort(raw.OPENAI_REASONING_EFFORT),
  hasOpenAI: openAiKey.length > 0,

  DATABASE_URL: databaseUrl || undefined,
  DIRECT_URL: raw.DIRECT_URL?.trim() || undefined,

  // In production JWT_SECRET is guaranteed present by the check above; in
  // dev/test we fall back to a known insecure value so the app still boots.
  JWT_SECRET: jwtSecret || (isProduction ? jwtSecret : DEV_JWT_SECRET),

  CORS_ORIGINS: parseCorsOrigins(raw.CORS_ORIGINS),
  APP_URL: raw.APP_URL?.trim() || "http://localhost:5173",

  STRIPE_SECRET_KEY: stripeSecretKey || undefined,
  STRIPE_WEBHOOK_SECRET: raw.STRIPE_WEBHOOK_SECRET?.trim() || undefined,
  STRIPE_PRICE_PRO_MONTHLY: raw.STRIPE_PRICE_PRO_MONTHLY?.trim() || undefined,
  STRIPE_PRICE_PRO_YEARLY: raw.STRIPE_PRICE_PRO_YEARLY?.trim() || undefined,
  hasStripe: stripeSecretKey.length > 0,

  CODE_EXECUTION_PROVIDER: raw.CODE_EXECUTION_PROVIDER,
  FREE_TIER_MONTHLY_INTERVIEWS: raw.FREE_TIER_MONTHLY_INTERVIEWS,
} as const;
