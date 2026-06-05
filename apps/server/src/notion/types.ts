import type {
  CodingChallenge,
  InterviewFormat,
  InterviewPlan,
  Level,
  Workspace,
} from "@interview-bot/shared";

/** A fixed, curated built-in interview (no AI generation). interviewerBrief is server-private. */
export type NotionBuiltin = {
  key: string;                    // stable url-safe id, e.g. "notion-coding-todo"
  format: InterviewFormat;
  title: string;
  company: string;                // "Notion"
  role: string;
  level: Level;
  durationMinutes: number;
  description: string;            // shown to candidate
  blurb: string;                  // one-line for the list card
  focusAreas: string[];
  evaluationCategories: string[];
  interviewPlan: InterviewPlan;
  codingChallenge: CodingChallenge; // human-readable problem statement (shown in session)
  workspace: Workspace;             // the editable/runnable files
  interviewerBrief: string;         // PRIVATE answer-key / bug-sheet for the AI interviewer
};
