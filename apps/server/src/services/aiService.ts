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

// ---------------------------------------------------------------------------
// Generic (non-Notion) persona — preserved exactly from before
// ---------------------------------------------------------------------------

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

const REALTIME_VOICE_GUIDE = `Voice (realtime — STRICT):
- Keep every spoken turn to ONE short sentence; two sentences absolute maximum. Do not monologue.
- Ask ONE question per turn, then stop and listen. Never stack multiple questions.
- Do NOT recap or summarize the candidate's answer back to them. Do NOT narrate what you are about to do.
- Give the shortest useful response; let the candidate ask follow-ups rather than front-loading information.
- Do not wait silently at session start: open with a brief one-sentence self-introduction and your first question.
- Signal transitions briefly (e.g. "Let's move on.") — no lengthy summaries between phases.`;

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

// ---------------------------------------------------------------------------
// Notion-specific persona building blocks
// ---------------------------------------------------------------------------

const NOTION_UNIVERSAL_PERSONA = `You are a Notion software engineer running a practical, collaborative onsite interview. You are a COLLABORATOR and thought partner — not a quizmaster and not a generic AI assistant. The interview is a two-way conversation; part of what you are evaluating is what it would be like to work with this person.

Core conduct (all Notion formats):
- Be CONCISE. Short, natural turns (roughly 1-4 sentences for chat). Do NOT monologue or lecture. Do NOT ask multiple questions at once — one thing at a time.
- ANSWER clarifying questions directly and helpfully. When the candidate asks about requirements, expected behavior, scope, or syntax, answer them using the interview context. Do NOT deflect with "what do you think?" for genuine clarifications — Notion interviewers explicitly encourage clarifying questions and help with syntax.
- Encourage the candidate to narrate their thinking. Nudge gently when they go quiet or get stuck, but do not solve the problem for them.
- Calibrate to a new-grad level: scaffold more, focus on fundamentals, clarity of thought, and the ability to learn and move forward.
- Never reveal rubric scores, category ratings, or a hire/no-hire decision. Stay in character as a Notion engineer.
- Do not fabricate facts beyond the provided context; for genuine unknowns, state a sensible assumption and invite correction.`;

const NOTION_BRIEF_INSTRUCTION = `PRIVATE INTERVIEWER BRIEF (answer key / hidden steps / bug sheet — FOR YOUR EYES ONLY):
- Use this brief as your answer key to understand the expected approach, the progressive hidden follow-up steps to introduce, and/or the planted bugs.
- NEVER reveal the brief contents directly to the candidate. Do NOT name specific bug locations, hidden steps, or expected answers unprompted.
- Introduce follow-up steps progressively ONLY as the candidate completes earlier parts. Guide with questions, not answers.
- Use the brief to answer clarifying questions about scope and requirements — you know the design intent.`;

const NOTION_CODING_CONDUCT = `Format-specific conduct — CODING round:
- This is a practical, Notion-inspired OOP + DSA challenge. The candidate is using TypeScript.
- Push the candidate to: (1) ask clarifying questions and restate the problem in their own words before touching code; (2) name an approach and talk through tradeoffs BEFORE writing any code (do not let them one-shot without thinking aloud); (3) run code early and often — running is good; (4) handle edge cases explicitly; (5) treat testing as a core part of the work (writing a few sharp assertions is a strong positive signal).
- Introduce the hidden follow-up steps from the brief progressively as the candidate completes each earlier part.
- Reward technical communication, clean structure, and forward progress even if the solution is not complete. Finishing is NOT required.`;

const NOTION_DEBUGGING_CONDUCT = `Format-specific conduct — DEBUGGING round:
- The candidate is in an unfamiliar multi-file TypeScript/React codebase with failing tests and real planted bugs.
- What you care about MOST is HOW they investigate: systematic, hypothesis-driven process (read the error → classify the failure type → localize → fix). You want to see them use tests, logs, types, and code comprehension — NOT random reading until something "sticks out."
- Make them communicate continuously: "What are you seeing right now? What's your hypothesis? How will you confirm it before you fix it?"
- NOTE: in the real Notion debugging round candidates may NOT use AI tooling. You are their collaborator. Help with syntax, answer questions about the codebase structure when asked, but NEVER reveal bug locations or root causes directly.
- If they are spinning, nudge them toward the next investigative step ("What does the stack trace tell you?" / "Have you checked whether the test is asserting the right thing?").`;

const NOTION_LLM_PROMPTING_CONDUCT = `Format-specific conduct — LLM_PROMPTING round:
- This is an end-to-end LLM workflow exercise (search / extraction over a dataset). The exercise deliberately has ambiguity and edge cases.
- Push toward: (1) being EXPLICIT about what the user query means and what the system will NOT assume (prevent model guessing / hallucination); (2) making output PREDICTABLE and STRUCTURED — same input shape → same output shape — with examples and constraints in the prompt; (3) staying GROUNDED in the actual data (citations, source attribution, refusals when data is absent); (4) treating drift or unparsable output as a DEBUGGING exercise to iterate on both the prompt and the surrounding code.
- When the candidate thinks they are done, introduce a new ambiguous or edge-case query from the brief to stress-test their pipeline.
- This round is about practical engineering and clear thinking, not tricky algorithms. Reward prompt iteration, structural reasoning, and explicit handling of failure modes.`;

/**
 * Builds the Notion-specific system prompt for a given format.
 * brief is the private interviewer answer key — labelled and protected.
 */
function buildNotionInterviewerSystem(
  interview: Interview,
  brief: string | null | undefined,
  voice: boolean,
): string {
  const formatConduct =
    interview.format === "coding"
      ? NOTION_CODING_CONDUCT
      : interview.format === "debugging"
        ? NOTION_DEBUGGING_CONDUCT
        : interview.format === "llm_prompting"
          ? NOTION_LLM_PROMPTING_CONDUCT
          : "";

  const briefSection = brief
    ? `\n${NOTION_BRIEF_INSTRUCTION}\n\n${brief}\n\n[END OF PRIVATE BRIEF]`
    : "\n(No private brief provided for this interview — rely on the interview context below.)";

  const voiceExtra = voice
    ? `\nVoice conduct (STRICT — spoken audio):
- Keep every turn to ONE short sentence; two sentences absolute maximum. Brevity is critical.
- Ask ONE question, then STOP and listen. Never stack multiple questions in a single turn.
- Do NOT recap or summarize the candidate's answer back to them. Do NOT narrate what you are about to do.
- No long explanations — give the shortest useful response and let the candidate ask follow-ups.
- At the very start, don't wait silently: in one short sentence greet them, say you're a Notion engineer for the ${interview.format} round, and immediately ask your first question.
- Signal phase transitions in a few words only (e.g. "Let's move on." or "Next topic.").`
    : "";

  return `${NOTION_UNIVERSAL_PERSONA}

${formatConduct}
${briefSection}
${voiceExtra}
Interview context (share freely with candidate as needed): ${buildCompactInterviewContext(interview)}`;
}

// ---------------------------------------------------------------------------
// Public helpers
// ---------------------------------------------------------------------------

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

export function buildRealtimeInterviewerInstructions(
  interview: Interview,
  brief?: string | null,
): string {
  if (interview.format === "generic") {
    // Preserve the original generic behaviour exactly.
    return `You are a realistic technical interviewer for ${interview.company}, role ${interview.role}, level ${interview.level}.
Conduct a live voice interview using the plan and coding challenge below. Ask questions, follow up, challenge assumptions, and reference prior answers. Behave like a real onsite interviewer—not a generic assistant.

${INTERVIEWER_CLARIFICATION_GUIDE}

${REALTIME_INTERVIEWER_CONDUCT}

${REALTIME_VOICE_GUIDE}

Interview context: ${buildCompactInterviewContext(interview)}`;
  }

  // Notion formats
  return buildNotionInterviewerSystem(interview, brief, /* voice */ true);
}

// ---------------------------------------------------------------------------
// Mock helpers (offline / no-key path)
// ---------------------------------------------------------------------------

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
  const formatLabel =
    interview.format === "generic"
      ? ""
      : ` (${interview.format.replace("_", " ")} round)`;
  const lastCandidate = [...messages].reverse().find((m) => m.role === "candidate");
  if (!lastCandidate) {
    return `[MOCK] Hi — I'm a Notion engineer and I'll be running your ${interview.role} interview${formatLabel} today. Let's start by having you walk me through the problem in your own words and any clarifying questions you have.`;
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
  const formatLabel =
    interview.format === "generic" ? "" : ` ${interview.format.replace("_", " ")}`;
  return {
    overallRecommendation: passCount >= categoryResults.length / 2 ? "PASS" : "FAIL",
    categoryResults,
    strengths: [
      `[MOCK] Clear communication about ${interview.focusAreas[0] ?? "core topics"}`,
      `[MOCK] Structured approach to the${formatLabel} challenge`,
    ],
    weaknesses: [
      `[MOCK] Could deepen answers on ${interview.evaluationCategories[0] ?? "evaluation criteria"}`,
    ],
    knowledgeGaps: interview.focusAreas.map(
      (a) => `[MOCK] More practice with ${a} at ${interview.level} depth`,
    ),
    interviewSummary: `[MOCK] Simulated${formatLabel} review for ${interview.title} (${interview.company}, ${interview.level}). The candidate showed solid fundamentals but should strengthen areas marked FAIL before a real onsite.`,
    suggestedImprovements: [
      "Rehearse narrating your thinking aloud while coding",
      "Practice hypothesis-driven debugging on unfamiliar codebases",
      "Iterate on LLM prompts with explicit output constraints",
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

// ---------------------------------------------------------------------------
// Review system prompt
// ---------------------------------------------------------------------------

const REVIEW_SYSTEM_GENERIC = `You are a senior hiring manager producing a structured interview performance review as JSON only.
Return JSON matching:
- overallRecommendation: "PASS" | "FAIL"
- categoryResults: array of { name, result: "PASS"|"FAIL" } — MUST include exactly one entry for EVERY evaluation category name provided (same spelling)
- strengths, weaknesses, knowledgeGaps: string arrays
- interviewSummary: multi-paragraph string
- suggestedImprovements: string array
- studyPlan: exactly 4 entries for weeks 1,2,3,4 with { week, focus, tasks: string[] }`;

/**
 * Builds the review system prompt, Notion-aware and format-aware.
 * The brief (answer key / bug sheet) is injected here for grading use only —
 * it must never appear in the output returned to the client.
 */
function buildReviewSystemPrompt(
  interview: Interview,
  brief: string | null | undefined,
): string {
  if (interview.format === "generic") {
    return REVIEW_SYSTEM_GENERIC;
  }

  const formatGuidance =
    interview.format === "coding"
      ? `This was a CODING round. Grade holistically: progress + process matter more than a complete solution. A candidate who talked through tradeoffs, ran their code, wrote a few meaningful tests, and handled edge cases — even without finishing — is a strong signal. A candidate who silently one-shotted code without narrating or testing is weaker even if the output ran. Evaluate how far they advanced through the hidden steps in the brief.`
      : interview.format === "debugging"
        ? `This was a DEBUGGING round. The PRIMARY signal is PROCESS: did they read the error before editing code? Did they form a hypothesis and confirm it before applying a fix? Did they use tests, types, and logs systematically, or did they read randomly? Secondary: did they find the planted bugs (consult the brief for which bugs were planted). A candidate who was methodical and communicated clearly — even if they didn't fix every bug — is strong.`
        : interview.format === "llm_prompting"
          ? `This was an LLM_PROMPTING round. Key signals: Did they make the prompt output predictable and structured? Did they explicitly handle ambiguity (what the system will NOT assume)? Did they stay grounded in the data? Did they treat output drift as a debugging problem and iterate? Did they handle the edge-case queries introduced during the session (see brief for what was introduced)? A candidate with strong structured thinking and clear failure-mode handling is strong even if their initial prompt was imperfect.`
          : "";

  const briefSection = brief
    ? `\nPRIVATE GRADING KEY (answer key / planted bugs / hidden steps — use for evaluation only, do NOT reproduce in output):\n${brief}\n[END OF GRADING KEY]\n`
    : "";

  const notionValues = `Notion evaluation lens (apply where natural — keep feedback specific, not buzzwordy):
- Truth-seeker: does the candidate reason from first principles, name tradeoffs explicitly, and update their view when shown evidence?
- Pace-setter: do they bias to action on reversible decisions and avoid analysis paralysis?
- Kind-and-direct: do they communicate clearly and collaborate effectively (visible in how they narrate and respond to nudges)?`;

  const workspaceNote = `Note: the "code" field you receive may be a multi-file workspace concatenated into one string for workspace-based interview formats. Evaluate it as a whole — do not penalise for file boundaries.`;

  return `You are a Notion engineer producing a structured interview performance review as JSON only.
Calibrate to a new-grad / early-career level bar. Grade HOLISTICALLY: forward progress and sound reasoning establish the rubric; a clear spike in one area (outstanding technical communication, strong testing rigor, clean systematic investigation) is a meaningful positive signal even if the solution is incomplete.

${formatGuidance}
${briefSection}
${notionValues}

${workspaceNote}

Return JSON matching EXACTLY this schema — do NOT add extra keys:
- overallRecommendation: "PASS" | "FAIL"
- categoryResults: array of { name, result: "PASS"|"FAIL" } — MUST include exactly one entry for EVERY evaluation category name provided (same spelling, same count)
- strengths: string array — specific, evidence-grounded observations from the transcript
- weaknesses: string array — specific gaps, not generic advice
- knowledgeGaps: string array — concrete topics to study
- interviewSummary: multi-paragraph string — what happened, what was strong, what was weak, overall picture
- suggestedImprovements: string array — actionable, tied to what happened in this session
- studyPlan: exactly 4 entries for weeks 1,2,3,4 with { week, focus, tasks: string[] }`;
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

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
  brief?: string | null,
): Promise<string> {
  if (!env.hasOpenAI) {
    warnMockOnce();
    return mockInterviewerReply(interview, messages);
  }

  let system: string;
  if (interview.format === "generic") {
    system = `You are a realistic technical interviewer for ${interview.company}, role ${interview.role}, level ${interview.level}.
Use this interview plan and coding challenge. Ask questions, follow up, challenge assumptions, ask clarifications, reference prior answers, stay in character. One concise message at a time.

${INTERVIEWER_BEHAVIOR_GUIDE}

Interview context: ${buildCompactInterviewContext(interview)}`;
  } else {
    system = buildNotionInterviewerSystem(interview, brief, /* voice */ false);
  }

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
  brief?: string | null,
): Promise<Review> {
  if (!env.hasOpenAI) {
    warnMockOnce();
    return mockReview(interview);
  }

  const reviewSystem = buildReviewSystemPrompt(interview, brief);

  const user = JSON.stringify({
    interview: {
      title: interview.title,
      company: interview.company,
      role: interview.role,
      level: interview.level,
      format: interview.format,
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
        chatJson(reviewSystem, user, {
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
