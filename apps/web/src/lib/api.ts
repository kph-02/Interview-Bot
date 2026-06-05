import type {
  BuiltinInterviewSummary,
  BuiltinsResponse,
  ChatMessage,
  ChatResponse,
  CodeRunResponse,
  CreateInterview,
  FinishRequest,
  FinishResponse,
  Interview,
  InterviewTemplate,
  InterviewWithSessionResponse,
  RunWorkspace,
  SaveTemplate,
  TemplateResponse,
  TemplatesResponse,
} from "@interview-bot/shared";

export type RealtimeSessionResponse = {
  clientSecret: string;
  model: string;
  expiresAt: number;
  sessionId?: string;
};

async function parseError(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string; message?: string };
    return data.error ?? data.message ?? res.statusText;
  } catch {
    return res.statusText;
  }
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) {
    throw new Error(await parseError(res));
  }
  return res.json() as Promise<T>;
}

export async function createInterview(
  body: CreateInterview,
): Promise<{ interview: Interview }> {
  return fetchJson("/api/interviews/create", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function getInterview(
  id: string,
): Promise<InterviewWithSessionResponse> {
  return fetchJson(`/api/interviews/${id}`);
}

export async function chatInterview(
  id: string,
  messages: ChatMessage[],
): Promise<ChatResponse> {
  return fetchJson(`/api/interviews/${id}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ messages }),
  });
}

export async function finishInterview(
  id: string,
  body: FinishRequest,
): Promise<FinishResponse> {
  return fetchJson(`/api/interviews/${id}/finish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function runCode(body: {
  language: "typescript" | "javascript";
  code: string;
}): Promise<CodeRunResponse> {
  return fetchJson("/api/code/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function listTemplates(): Promise<InterviewTemplate[]> {
  const data = await fetchJson<TemplatesResponse>("/api/templates");
  return data.templates;
}

export async function saveTemplate(
  body: SaveTemplate,
): Promise<InterviewTemplate> {
  const data = await fetchJson<TemplateResponse>("/api/templates", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return data.template;
}

export async function deleteTemplate(id: string): Promise<void> {
  await fetchJson(`/api/templates/${id}`, { method: "DELETE" });
}

export async function startFromTemplate(
  id: string,
): Promise<{ interview: Interview }> {
  return fetchJson(`/api/templates/${id}/start`, { method: "POST" });
}

export async function createRealtimeSession(
  interviewId: string,
): Promise<RealtimeSessionResponse> {
  return fetchJson("/api/realtime/session", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ interviewId }),
  });
}

export async function checkHealth(): Promise<{ ok: boolean }> {
  return fetchJson("/api/health");
}

export async function listBuiltins(): Promise<BuiltinInterviewSummary[]> {
  const data = await fetchJson<BuiltinsResponse>("/api/builtins");
  return data.builtins;
}

export async function startBuiltin(key: string): Promise<{ interview: Interview }> {
  return fetchJson(`/api/builtins/${key}/start`, { method: "POST" });
}

export async function runWorkspace(body: RunWorkspace): Promise<CodeRunResponse> {
  return fetchJson("/api/code/run-workspace", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}
