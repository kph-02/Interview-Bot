import type {
  Interview,
  InterviewTemplate,
  Review,
  ChatMessage,
} from "@interview-bot/shared";
import type {
  Interview as DbInterview,
  InterviewSession,
  InterviewTemplate as DbInterviewTemplate,
} from "@prisma/client";

export function parseInterviewRow(row: DbInterview): Interview {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    role: row.role,
    level: row.level as Interview["level"],
    durationMinutes: row.durationMinutes,
    description: row.description,
    focusAreas: JSON.parse(row.focusAreas) as string[],
    evaluationCategories: JSON.parse(row.evaluationCategories) as string[],
    interviewPlan: JSON.parse(row.interviewPlan) as Interview["interviewPlan"],
    codingChallenge: JSON.parse(row.codingChallenge) as Interview["codingChallenge"],
    createdAt: row.createdAt.toISOString(),
    format: (row.format as Interview["format"]) ?? "generic",
    workspace: row.workspace ? (JSON.parse(row.workspace) as Interview["workspace"]) : undefined,
  };
}

export function getInterviewBrief(row: { interviewerBrief: string | null }): string | null {
  return row.interviewerBrief ?? null;
}

export function parseTemplateRow(row: DbInterviewTemplate): InterviewTemplate {
  return {
    id: row.id,
    name: row.name,
    title: row.title,
    company: row.company,
    role: row.role,
    level: row.level as InterviewTemplate["level"],
    durationMinutes: row.durationMinutes,
    description: row.description,
    focusAreas: JSON.parse(row.focusAreas) as string[],
    evaluationCategories: JSON.parse(row.evaluationCategories) as string[],
    createdAt: row.createdAt.toISOString(),
  };
}

export function parseSessionReview(
  session: Pick<InterviewSession, "id" | "transcript" | "codeSubmission" | "review" | "completedAt">,
) {
  return {
    id: session.id,
    transcript: JSON.parse(session.transcript) as ChatMessage[],
    codeSubmission: session.codeSubmission,
    review: session.review ? (JSON.parse(session.review) as Review) : null,
    completedAt: session.completedAt?.toISOString() ?? null,
  };
}
