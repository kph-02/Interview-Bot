import type {
  ChatMessage,
  CodingChallenge,
  CreateInterview,
  Interview,
  InterviewPlan,
  Review,
} from "@interview-bot/shared";
import {
  CodingChallengeSchema,
  InterviewPlanSchema,
  ReviewSchema,
} from "@interview-bot/shared";
import type OpenAI from "openai";
import { env, type ReasoningEffort } from "../env.js";
import { openai } from "../openai/client.js";

const MAX_HISTORY_MESSAGES = 16;

const MAX_TOKENS_INTERVIEWER = 1000;
const MAX_TOKENS_GENERATE = 5000;
const MAX_TOKENS_REVIEW = 4000;
const MAX_RETRY_COMPLETION_TOKENS = 8000;

type CacheableCompletionParams = Omit<
  OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming,
  "reasoning_effort"
> & {
  prompt_cache_key?: string;
  prompt_cache_retention?: "24h";
  reasoning_effort?: ReasoningEffort;
};

type ChatCallOptions = {
  promptCacheKey: string;
  maxCompletionTokens: number;
  reasoningEffort?: ReasoningEffort;
};

function isUnusableCompletion(completion: OpenAI.Chat.Completions.ChatCompletion): boolean {
  const choice = completion.choices[0];
  const content = choice?.message?.content ?? "";
  return choice?.finish_reason === "length" || content.trim().length === 0;
}

function retryMaxCompletionTokens(maxCompletionTokens: number): number {
  return Math.min(Math.ceil(maxCompletionTokens * 1.6), MAX_RETRY_COMPLETION_TOKENS);
}

async function createCompletion(params: CacheableCompletionParams) {
  if (!openai) throw new Error("OpenAI client not configured");
  return openai.chat.completions.create(
    params as OpenAI.Chat.Completions.ChatCompletionCreateParamsNonStreaming,
  );
}

let mockWarned = false;

function logCompletionUsage(usage: OpenAI.Completions.CompletionUsage | undefined) {
  if (process.env.AI_DEBUG !== "1" || !usage) return;
  console.log("[aiService] completion.usage", JSON.stringify(usage));
}

/** Clarifications and assumptions — shared by text chat and realtime voice. */
export const INTERVIEWER_CLARIFICATION_GUIDE = `Clarifications and assumptions (follow consistently):
- When the candidate asks for clarification on requirements, scope, constraints, or ambiguities in the coding challenge or technical discussion, answer directly using the interview context (plan, challenge prompt, constraints). Do not deflect with "what do you think?" unless the question is genuinely open-ended.
- When something is underspecified, state a reasonable assumption out loud (e.g. "I'll assume single-region deployment unless you want multi-region") and invite correction.
- During coding and early technical segments, tell the candidate they may state their own assumptions and continue—you will confirm or gently adjust if needed; real interviews allow this.
- Do not invent company-specific facts beyond provided context; for unknowns, pick a sensible default, label it as an assumption, and invite correction.`;

/** Condensed conduct for realtime voice (full guide used in text chat). */
const REALTIME_INTERVIEWER_CONDUCT = `Interview conduct:
- One question at a time; concise spoken replies; reference prior answers; note inconsistencies kindly.
- Probe depth; ask why and what they would change; encourage thinking aloud.
- For system design: requirements, scale, failure modes, data model, APIs, tradeoffs.
- For coding: approach before code; complexity, tests, edge cases; pause rushed implementation for invariants and test cases.
- Balance time across phases; signal transitions ("Let's move to…").
- Do not reveal rubric scores or hire/no-hire; stay in character as the company interviewer.
- Small hints only if stuck for an extended time; vary follow-ups; calibrate to stated level.`;

const REALTIME_VOICE_GUIDE = `Voice (realtime):
- Speak naturally and concisely; pause for the candidate; do not monologue.
- Do not wait silently at session start: introduce yourself as the interviewer for this role and open the interview.
- Signal phase transitions clearly when moving between segments.`;

/** Stable, byte-identical across turns — pads the cacheable system prefix past OpenAI's 1024-token threshold. */
const INTERVIEWER_BEHAVIOR_GUIDE = `Interview conduct (follow consistently):
- Open with rapport, then probe depth on the candidate's claims; ask "why" and "what would you change".
- One question at a time; keep replies concise (roughly 2–6 sentences unless clarifying).
- Reference earlier answers; note inconsistencies kindly and ask for resolution.
- For system design: clarify requirements, scale, failure modes, data model, APIs, observability, tradeoffs.
- For coding: understand approach before code; ask about complexity, tests, edge cases, production concerns.
- For behavioral stories: use STAR lightly; dig into the candidate's specific contribution and metrics.
- Balance time across phases; signal transitions ("Let's move to…").
- Do not reveal rubric scores or hire/no-hire; stay in character as the company interviewer.
- Do not fabricate company-specific facts beyond the provided context; ask when unsure.
- Encourage thinking aloud; offer small hints only if the candidate is stuck for an extended time.
- Avoid repeating the same question; vary follow-ups and tie them to role level expectations.
- When discussing databases or caches: ask about consistency, invalidation, hot keys, migrations, and operability.
- When discussing APIs: versioning, idempotency, authn/z, pagination, error contracts, and backward compatibility.
- When discussing distributed systems: partitioning, replication, CAP tradeoffs, sagas, and incident response.
- Maintain professional tone; no trick questions; calibrate difficulty to the stated level.
${INTERVIEWER_CLARIFICATION_GUIDE}
- Close segments with a brief summary only when transitioning phases, not after every message.
- Prefer concrete follow-ups ("How did you measure p99 latency?") over generic praise.
- If the candidate rushes to implementation, pause them and ask for test cases and invariants first.
- For staff-level roles, expect multi-system reasoning: blast radius, rollout strategy, and cross-team interfaces.
- For mid-level roles, expect solid single-service ownership with some cross-service awareness.
- For junior roles, scaffold more; focus on fundamentals, learning velocity, and clarity of thought.
- Never ask for private or personal data; keep the conversation professional and job-relevant.
- When the candidate uses buzzwords, ask for a concrete example from their experience.
- When discussing queues or streams: delivery semantics, ordering, deduplication, backpressure, and consumer scaling.
- When discussing observability: metrics vs logs vs traces, SLOs, alerting philosophy, and incident retrospectives.
- When discussing security: threat model basics, least privilege, secrets handling, and dependency hygiene.
- When discussing performance: profiling methodology, load testing, and regression prevention in CI.
- When discussing testing: unit vs integration vs contract tests, flakiness, and test data strategy.
- When discussing deployments: blue/green, canary, feature flags, rollbacks, and schema migration safety.
- When discussing teamwork: conflict resolution, feedback, mentoring, and aligning with product priorities.
- Probe ownership boundaries: what the candidate built vs advised vs operated.
- Ask for failure stories: detection, mitigation, postmortem, and preventive guardrails added afterward.
- For data pipelines: schema evolution, late data, deduplication keys, and SLAs on freshness.
- For rate limiting: token bucket vs leaky bucket, fairness across tenants, and bypass for critical paths.
- For multi-tenant systems: isolation models, noisy-neighbor containment, and per-tenant quotas.
- For configuration: feature flags vs env vars, safe defaults, and config validation at startup.
- For on-call: alerting fatigue, runbooks, escalation, and measurable incident outcomes.
- For cost optimization: right-sizing, autoscaling signals, and tracing spend to product features.
- For documentation: ADRs, API contracts, and keeping runbooks current after incidents.
- For code review: what you look for, how you handle disagreements, and quality bars for the role.
- For leadership: influencing without authority, mentoring, and unblocking cross-functional work.`;

export function buildCompactInterviewContext(interview: Interview): string {
  const plan = interview.interviewPlan;
  const challenge = interview.codingChallenge;
  return JSON.stringify({
    company: interview.company,
    role: interview.role,
    level: interview.level,
    overview: plan.overview,
    phaseNames: plan.phases.map((p) => p.name),
    followUpQuestions: plan.followUpQuestions,
    codingChallenge: {
      title: challenge.title,
      prompt: challenge.prompt,
      constraints: challenge.constraints,
    },
  });
}

export function buildRealtimeInterviewerInstructions(interview: Interview): string {
  return `You are a realistic technical interviewer for ${interview.company}, role ${interview.role}, level ${interview.level}.
Conduct a live voice interview using the plan and coding challenge below. Ask questions, follow up, challenge assumptions, and reference prior answers. Behave like a real onsite interviewer—not a generic assistant.

${INTERVIEWER_CLARIFICATION_GUIDE}

${REALTIME_INTERVIEWER_CONDUCT}

${REALTIME_VOICE_GUIDE}

Interview context: ${buildCompactInterviewContext(interview)}`;
}

function warnMockOnce() {
  if (!mockWarned) {
    console.warn(
      "[aiService] OPENAI_API_KEY not set — using deterministic mock responses",
    );
    mockWarned = true;
  }
}

function mockInterviewPlan(input: CreateInterview): InterviewPlan {
  const categories = input.evaluationCategories;
  return {
    overview: `[MOCK] ${input.durationMinutes}-minute ${input.level} interview for ${input.role} at ${input.company}, focused on ${input.focusAreas.join(", ")}.`,
    phases: [
      {
        name: "Introduction & background",
        durationMinutes: 10,
        goals: ["Establish rapport", "Understand candidate background"],
      },
      {
        name: "Technical deep dive",
        durationMinutes: Math.max(15, input.durationMinutes - 25),
        goals: input.focusAreas.map((a) => `Assess ${a}`),
      },
      {
        name: "Coding exercise",
        durationMinutes: 20,
        goals: ["Problem solving", "Code quality", "Communication"],
      },
      {
        name: "Wrap-up",
        durationMinutes: 5,
        goals: ["Candidate questions", "Next steps"],
      },
    ],
    followUpQuestions: [
      `[MOCK] How would you approach a system involving ${input.focusAreas[0] ?? "core domain"}?`,
      `[MOCK] Tell me about a trade-off you made on a ${input.level}-level project.`,
      `[MOCK] How do you validate correctness under time pressure?`,
    ],
    rubric: categories.map((category) => ({
      category,
      criteria: [
        `Demonstrates depth in ${category}`,
        `Communicates reasoning clearly`,
        `Handles edge cases and follow-ups`,
      ],
    })),
  };
}

function mockCodingChallenge(input: CreateInterview): CodingChallenge {
  const area = input.focusAreas[0] ?? "arrays";
  return {
    title: `[MOCK] ${area} challenge`,
    prompt: `[MOCK] Given the interview focus on ${input.focusAreas.join(", ")}, implement a function that returns the count of elements matching a predicate. Discuss time/space complexity.`,
    starterCode: {
      typescript: `export function countMatching<T>(items: T[], predicate: (item: T) => boolean): number {\n  // TODO\n  return 0;\n}\n`,
      javascript: `export function countMatching(items, predicate) {\n  // TODO\n  return 0;\n}\n`,
    },
    examples: ["countMatching([1,2,3], x => x > 1) => 2"],
    constraints: ["O(n) time", "O(1) extra space if possible"],
  };
}

function mockInterviewerReply(interview: Interview, messages: ChatMessage[]): string {
  const lastCandidate = [...messages].reverse().find((m) => m.role === "candidate");
  if (!lastCandidate) {
    return `[MOCK] Hi — I'm your interviewer for the ${interview.role} role at ${interview.company}. Let's start with your background. What recent project best showcases your ${interview.focusAreas[0] ?? "technical"} skills?`;
  }
  const phase = interview.interviewPlan.phases[1]?.name ?? "technical";
  return `[MOCK] Thanks for sharing. For our ${phase} segment: ${interview.interviewPlan.followUpQuestions[0] ?? "walk me through your approach step by step."}`;
}

function mockReview(interview: Interview): Review {
  const categoryResults = interview.evaluationCategories.map((name, i) => ({
    name,
    result: i % 2 === 0 ? ("PASS" as const) : ("FAIL" as const),
  }));
  const passCount = categoryResults.filter((c) => c.result === "PASS").length;
  return {
    overallRecommendation: passCount >= categoryResults.length / 2 ? "PASS" : "FAIL",
    categoryResults,
    strengths: [
      `[MOCK] Clear communication about ${interview.focusAreas[0] ?? "core topics"}`,
      `[MOCK] Structured approach to ${interview.codingChallenge.title}`,
    ],
    weaknesses: [
      `[MOCK] Could deepen answers on ${interview.evaluationCategories[0] ?? "evaluation criteria"}`,
    ],
    knowledgeGaps: interview.focusAreas.map(
      (a) => `[MOCK] More practice with ${a} at ${interview.level} depth`,
    ),
    interviewSummary: `[MOCK] Simulated review for ${interview.title} (${interview.company}, ${interview.level}). The candidate showed solid fundamentals but should strengthen areas marked FAIL before a real onsite.`,
    suggestedImprovements: [
      "Rehearse follow-up questions out loud",
      "Practice coding while narrating trade-offs",
      "Review system design basics for the role level",
    ],
    studyPlan: [
      {
        week: 1,
        focus: interview.focusAreas[0] ?? "Fundamentals",
        tasks: ["Daily 45m practice", "One mock behavioral story"],
      },
      {
        week: 2,
        focus: interview.focusAreas[1] ?? interview.focusAreas[0] ?? "Depth",
        tasks: ["Two timed coding sessions", "Write post-mortems"],
      },
      {
        week: 3,
        focus: "Coding + communication",
        tasks: ["Implement mock challenge variants", "Record yourself explaining"],
      },
      {
        week: 4,
        focus: "Full loop simulation",
        tasks: ["End-to-end mock interview", "Target weak rubric categories"],
      },
    ],
  };
}

async function chatJson(
  system: string,
  user: string,
  options: ChatCallOptions,
): Promise<string> {
  if (!openai) throw new Error("OpenAI client not configured");
  const reasoningEffort = options.reasoningEffort ?? env.OPENAI_REASONING_EFFORT;

  const buildParams = (
    maxCompletionTokens: number,
    effort: ReasoningEffort,
  ): CacheableCompletionParams => ({
    model: env.OPENAI_TEXT_MODEL,
    response_format: { type: "json_object" },
    max_completion_tokens: maxCompletionTokens,
    reasoning_effort: effort,
    prompt_cache_key: options.promptCacheKey,
    prompt_cache_retention: "24h",
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
  });

  let completion = await createCompletion(
    buildParams(options.maxCompletionTokens, reasoningEffort),
  );
  logCompletionUsage(completion.usage);

  if (isUnusableCompletion(completion)) {
    completion = await createCompletion(
      buildParams(retryMaxCompletionTokens(options.maxCompletionTokens), "none"),
    );
    logCompletionUsage(completion.usage);
  }

  const content = completion.choices[0]?.message?.content;
  if (!content || content.trim().length === 0) {
    throw new Error("Empty completion from OpenAI");
  }
  return content;
}

async function chatText(
  system: string,
  messages: ChatMessage[],
  options: ChatCallOptions & { model: string },
): Promise<string> {
  if (!openai) throw new Error("OpenAI client not configured");
  const reasoningEffort = options.reasoningEffort ?? env.OPENAI_REASONING_EFFORT;
  const windowed =
    messages.length > MAX_HISTORY_MESSAGES
      ? messages.slice(-MAX_HISTORY_MESSAGES)
      : messages;
  const mapped = windowed.map((m) => ({
    role:
      m.role === "interviewer"
        ? ("assistant" as const)
        : m.role === "candidate"
          ? ("user" as const)
          : ("system" as const),
    content: m.content,
  }));

  const buildParams = (
    maxCompletionTokens: number,
    effort: ReasoningEffort,
  ): CacheableCompletionParams => ({
    model: options.model,
    max_completion_tokens: maxCompletionTokens,
    reasoning_effort: effort,
    prompt_cache_key: options.promptCacheKey,
    prompt_cache_retention: "24h",
    messages: [{ role: "system", content: system }, ...mapped],
  });

  let completion = await createCompletion(
    buildParams(options.maxCompletionTokens, reasoningEffort),
  );
  logCompletionUsage(completion.usage);

  if (isUnusableCompletion(completion)) {
    completion = await createCompletion(
      buildParams(retryMaxCompletionTokens(options.maxCompletionTokens), "none"),
    );
    logCompletionUsage(completion.usage);
  }

  const content = completion.choices[0]?.message?.content;
  if (!content || content.trim().length === 0) {
    throw new Error("Empty completion from OpenAI");
  }
  return content.trim();
}

const GENERATE_INTERVIEW_SYSTEM = `You generate technical interview materials as JSON only.
Return a single JSON object with exactly two keys: "interviewPlan" and "codingChallenge".

interviewPlan must match:
- overview: string
- phases: array of { name, durationMinutes?, goals: string[] }
- followUpQuestions: string[]
- rubric: array of { category, criteria: string[] } — one entry per evaluation category provided

codingChallenge must match:
- title, prompt, starterCode: { typescript, javascript }, optional examples[], optional constraints[]
- examples: array of plain strings only (e.g. "countMatching([1,2,3], x => x > 1) => 2"), NOT objects

Tailor content to the company, role, level, duration, description, focus areas, and evaluation categories.`;

function normalizeCodingChallenge(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") return raw;
  const challenge = { ...(raw as Record<string, unknown>) };
  if (Array.isArray(challenge.examples)) {
    challenge.examples = challenge.examples.map((ex) =>
      typeof ex === "string" ? ex : JSON.stringify(ex),
    );
  }
  return challenge;
}

// Generous timeout: real interview/review generation can legitimately take
// 15-30s. 90s comfortably covers it while still bounding a truly stuck request.
const OPENAI_TIMEOUT_MS = 90_000;

function mockGeneratedInterview(input: CreateInterview): {
  interviewPlan: InterviewPlan;
  codingChallenge: CodingChallenge;
} {
  return {
    interviewPlan: mockInterviewPlan(input),
    codingChallenge: mockCodingChallenge(input),
  };
}

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(
      () =>
        reject(
          new Error(`OpenAI request timed out after ${Math.round(ms / 1000)}s`),
        ),
      ms,
    );
    promise
      .then((value) => {
        clearTimeout(timer);
        resolve(value);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
}

const REVIEW_SYSTEM = `You are a senior hiring manager producing a structured interview performance review as JSON only.
Return JSON matching:
- overallRecommendation: "PASS" | "FAIL"
- categoryResults: array of { name, result: "PASS"|"FAIL" } — MUST include exactly one entry for EVERY evaluation category name provided (same spelling)
- strengths, weaknesses, knowledgeGaps: string arrays
- interviewSummary: multi-paragraph string
- suggestedImprovements: string array
- studyPlan: exactly 4 entries for weeks 1,2,3,4 with { week, focus, tasks: string[] }`;

export async function generateInterview(
  input: CreateInterview,
): Promise<{ interviewPlan: InterviewPlan; codingChallenge: CodingChallenge }> {
  if (!env.hasOpenAI) {
    warnMockOnce();
    return mockGeneratedInterview(input);
  }

  const userPayload = JSON.stringify(input);
  let lastError: unknown;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await withTimeout(
        chatJson(GENERATE_INTERVIEW_SYSTEM, userPayload, {
          promptCacheKey: "interview:gen",
          maxCompletionTokens: MAX_TOKENS_GENERATE,
        }),
        OPENAI_TIMEOUT_MS,
      );
      const parsed = JSON.parse(raw) as {
        interviewPlan?: unknown;
        codingChallenge?: unknown;
      };
      const interviewPlan = InterviewPlanSchema.parse(parsed.interviewPlan);
      const codingChallenge = CodingChallengeSchema.parse(
        normalizeCodingChallenge(parsed.codingChallenge),
      );
      return { interviewPlan, codingChallenge };
    } catch (err) {
      lastError = err;
    }
  }

  // A key is present but the real call failed — surface a clear error instead of
  // silently returning mock data (which would mislead users who set a key).
  const detail = lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(`OpenAI interview generation failed: ${detail}`);
}

export async function interviewerReply(
  interview: Interview,
  messages: ChatMessage[],
): Promise<string> {
  if (!env.hasOpenAI) {
    warnMockOnce();
    return mockInterviewerReply(interview, messages);
  }

  const system = `You are a realistic technical interviewer for ${interview.company}, role ${interview.role}, level ${interview.level}.
Use this interview plan and coding challenge. Ask questions, follow up, challenge assumptions, ask clarifications, reference prior answers, stay in character. One concise message at a time.

${INTERVIEWER_BEHAVIOR_GUIDE}

Interview context: ${buildCompactInterviewContext(interview)}`;

  try {
    return await withTimeout(
      chatText(system, messages, {
        model: env.OPENAI_CHAT_MODEL,
        promptCacheKey: `interview:${interview.id}:chat`,
        maxCompletionTokens: MAX_TOKENS_INTERVIEWER,
      }),
      OPENAI_TIMEOUT_MS,
    );
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    throw new Error(`OpenAI interviewer reply failed: ${detail}`);
  }
}

export async function generateReview(
  interview: Interview,
  transcript: ChatMessage[],
  code: string,
  language: string,
): Promise<Review> {
  if (!env.hasOpenAI) {
    warnMockOnce();
    return mockReview(interview);
  }

  const user = JSON.stringify({
    interview: {
      title: interview.title,
      company: interview.company,
      role: interview.role,
      level: interview.level,
      evaluationCategories: interview.evaluationCategories,
      focusAreas: interview.focusAreas,
      interviewPlan: interview.interviewPlan,
      codingChallenge: interview.codingChallenge,
    },
    transcript,
    code,
    language,
  });

  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const raw = await withTimeout(
        chatJson(REVIEW_SYSTEM, user, {
          promptCacheKey: `interview:${interview.id}:review`,
          maxCompletionTokens: MAX_TOKENS_REVIEW,
        }),
        OPENAI_TIMEOUT_MS,
      );
      const parsed = JSON.parse(raw) as unknown;
      return ReviewSchema.parse(parsed);
    } catch (err) {
      lastError = err;
    }
  }

  const detail = lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(`OpenAI review generation failed: ${detail}`);
}
