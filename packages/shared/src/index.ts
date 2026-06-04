import { z } from "zod";

export const Level = z.enum(["Junior", "Mid", "Senior", "Staff", "Principal"]);
export type Level = z.infer<typeof Level>;

export const EvaluationCategorySchema = z.object({
  id: z.string().optional(),
  name: z.string(),
});
export type EvaluationCategory = z.infer<typeof EvaluationCategorySchema>;

export const CategoryResultSchema = z.object({
  name: z.string(),
  result: z.enum(["PASS", "FAIL"]),
});
export type CategoryResult = z.infer<typeof CategoryResultSchema>;

export const ChatRoleSchema = z.enum(["interviewer", "candidate", "system"]);
export type ChatRole = z.infer<typeof ChatRoleSchema>;

export type ChatMessage = {
  role: ChatRole;
  content: string;
  ts?: number;
};

export const ChatMessageSchema = z.object({
  role: ChatRoleSchema,
  content: z.string(),
  ts: z.number().optional(),
});

export const CreateInterviewSchema = z.object({
  title: z.string().min(1),
  company: z.string(),
  role: z.string(),
  level: Level,
  durationMinutes: z.number().int().positive(),
  description: z.string(),
  focusAreas: z.array(z.string()),
  evaluationCategories: z.array(z.string()),
});
export type CreateInterview = z.infer<typeof CreateInterviewSchema>;

export const CodingChallengeSchema = z.object({
  title: z.string(),
  prompt: z.string(),
  starterCode: z.object({
    typescript: z.string(),
    javascript: z.string(),
  }),
  examples: z.array(z.string()).optional(),
  constraints: z.array(z.string()).optional(),
});
export type CodingChallenge = z.infer<typeof CodingChallengeSchema>;

export const InterviewPlanSchema = z.object({
  overview: z.string(),
  phases: z.array(
    z.object({
      name: z.string(),
      durationMinutes: z.number().optional(),
      goals: z.array(z.string()),
    }),
  ),
  followUpQuestions: z.array(z.string()),
  rubric: z.array(
    z.object({
      category: z.string(),
      criteria: z.array(z.string()),
    }),
  ),
});
export type InterviewPlan = z.infer<typeof InterviewPlanSchema>;

export const InterviewSchema = z.object({
  id: z.string(),
  title: z.string(),
  company: z.string(),
  role: z.string(),
  level: Level,
  durationMinutes: z.number(),
  description: z.string(),
  focusAreas: z.array(z.string()),
  evaluationCategories: z.array(z.string()),
  interviewPlan: InterviewPlanSchema,
  codingChallenge: CodingChallengeSchema,
  createdAt: z.string(),
});
export type Interview = z.infer<typeof InterviewSchema>;

export const ChatRequestSchema = z.object({
  messages: z.array(
    z.object({
      role: ChatRoleSchema,
      content: z.string(),
    }),
  ),
});
export type ChatRequest = z.infer<typeof ChatRequestSchema>;

export type ChatResponse = {
  reply: ChatMessage;
  messages: ChatMessage[];
};

export const CodeRunSchema = z.object({
  language: z.enum(["typescript", "javascript"]),
  code: z.string(),
});
export type CodeRun = z.infer<typeof CodeRunSchema>;

export type CodeRunResponse = {
  stdout: string;
  stderr: string;
  durationMs: number;
  timedOut: boolean;
};

export const FinishRequestSchema = z.object({
  transcript: z.array(ChatMessageSchema),
  code: z.string(),
  language: z.enum(["typescript", "javascript"]),
});
export type FinishRequest = z.infer<typeof FinishRequestSchema>;

export const ReviewSchema = z.object({
  overallRecommendation: z.enum(["PASS", "FAIL"]),
  categoryResults: z.array(CategoryResultSchema),
  strengths: z.array(z.string()),
  weaknesses: z.array(z.string()),
  knowledgeGaps: z.array(z.string()),
  interviewSummary: z.string(),
  suggestedImprovements: z.array(z.string()),
  studyPlan: z.array(
    z.object({
      week: z.number(),
      focus: z.string(),
      tasks: z.array(z.string()),
    }),
  ),
});
export type Review = z.infer<typeof ReviewSchema>;

export type FinishResponse = {
  sessionId: string;
  review: Review;
};

// A saved, reusable interview "type" (the creation config minus generated content).
export const SaveTemplateSchema = CreateInterviewSchema.extend({
  name: z.string().min(1),
});
export type SaveTemplate = z.infer<typeof SaveTemplateSchema>;

export const InterviewTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  title: z.string(),
  company: z.string(),
  role: z.string(),
  level: Level,
  durationMinutes: z.number(),
  description: z.string(),
  focusAreas: z.array(z.string()),
  evaluationCategories: z.array(z.string()),
  createdAt: z.string(),
});
export type InterviewTemplate = z.infer<typeof InterviewTemplateSchema>;

export type TemplatesResponse = { templates: InterviewTemplate[] };
export type TemplateResponse = { template: InterviewTemplate };

export type InterviewWithSessionResponse = {
  interview: Interview;
  session: {
    id: string;
    transcript: ChatMessage[];
    codeSubmission: string | null;
    review: Review | null;
    completedAt: string | null;
  } | null;
};

// ===========================================================================
// Auth & Billing contract (shared between web + server)
// ===========================================================================

export const PlanId = z.enum(["free", "pro"]);
export type PlanId = z.infer<typeof PlanId>;

export const SignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().optional(),
});
export type Signup = z.infer<typeof SignupSchema>;

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type Login = z.infer<typeof LoginSchema>;

export const AuthUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string().nullable(),
  plan: z.string(),
  subscriptionStatus: z.string(),
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const AuthResponseSchema = z.object({
  user: AuthUserSchema,
});
export type AuthResponse = z.infer<typeof AuthResponseSchema>;

export const CheckoutRequestSchema = z.object({
  priceId: z.string().min(1),
});
export type CheckoutRequest = z.infer<typeof CheckoutRequestSchema>;

export const CheckoutResponseSchema = z.object({
  url: z.string(),
});
export type CheckoutResponse = z.infer<typeof CheckoutResponseSchema>;

export const PortalResponseSchema = z.object({
  url: z.string(),
});
export type PortalResponse = z.infer<typeof PortalResponseSchema>;

export const BillingStatusSchema = z.object({
  plan: z.string(),
  status: z.string(),
  currentPeriodEnd: z.string().nullable(),
  cancelAtPeriodEnd: z.boolean(),
});
export type BillingStatus = z.infer<typeof BillingStatusSchema>;
