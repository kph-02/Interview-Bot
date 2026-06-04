import type {
  AuthResponse,
  AuthUser,
  BillingStatus,
  ChatMessage,
  ChatResponse,
  CheckoutResponse,
  CodeRunResponse,
  CreateInterview,
  FinishRequest,
  FinishResponse,
  Interview,
  InterviewTemplate,
  InterviewWithSessionResponse,
  Login,
  PortalResponse,
  SaveTemplate,
  Signup,
  TemplateResponse,
  TemplatesResponse,
} from "@interview-bot/shared";

export type RealtimeSessionResponse = {
  clientSecret: string;
  model: string;
  expiresAt: number;
  sessionId?: string;
};

export type BillingConfig = {
  stripeEnabled: boolean;
  prices: {
    proMonthly: string | null;
    proYearly: string | null;
  };
};

/** Error codes the API returns for billing/quota enforcement. */
export type ApiErrorCode = "QUOTA_EXCEEDED" | "UPGRADE_REQUIRED" | string;

/** Typed error carrying the HTTP status and optional machine-readable code. */
export class ApiError extends Error {
  readonly status: number;
  readonly code?: ApiErrorCode;

  constructor(message: string, status: number, code?: ApiErrorCode) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }

  /** True when the server is telling us the user must upgrade their plan. */
  get isUpgradeRequired(): boolean {
    return (
      this.status === 402 &&
      (this.code === "QUOTA_EXCEEDED" || this.code === "UPGRADE_REQUIRED")
    );
  }
}

async function buildError(res: Response): Promise<ApiError> {
  let message = res.statusText;
  let code: string | undefined;
  try {
    const data = (await res.json()) as {
      error?: string;
      message?: string;
      code?: string;
    };
    message = data.error ?? data.message ?? res.statusText;
    code = data.code;
  } catch {
    /* non-JSON body; fall back to statusText */
  }
  return new ApiError(message, res.status, code);
}

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { credentials: "include", ...init });
  if (!res.ok) {
    throw await buildError(res);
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

// ===========================================================================
// Auth
// ===========================================================================

export async function signup(body: Signup): Promise<AuthUser> {
  const data = await fetchJson<AuthResponse>("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return data.user;
}

export async function login(body: Login): Promise<AuthUser> {
  const data = await fetchJson<AuthResponse>("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return data.user;
}

export async function logout(): Promise<void> {
  await fetchJson<{ ok: true }>("/api/auth/logout", { method: "POST" });
}

/** Returns the current user, or null when the session is missing/expired (401). */
export async function getMe(): Promise<AuthUser | null> {
  try {
    const data = await fetchJson<AuthResponse>("/api/auth/me");
    return data.user;
  } catch (err) {
    if (err instanceof ApiError && err.status === 401) {
      return null;
    }
    throw err;
  }
}

// ===========================================================================
// Billing
// ===========================================================================

export async function getBillingConfig(): Promise<BillingConfig> {
  return fetchJson<BillingConfig>("/api/billing/config");
}

export async function getBillingStatus(): Promise<BillingStatus> {
  return fetchJson<BillingStatus>("/api/billing/status");
}

/** Starts a Stripe Checkout session and redirects the browser to it. */
export async function startCheckout(priceId: string): Promise<void> {
  const data = await fetchJson<CheckoutResponse>("/api/billing/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ priceId }),
  });
  window.location.href = data.url;
}

/** Opens the Stripe customer portal by redirecting the browser to it. */
export async function openPortal(): Promise<void> {
  const data = await fetchJson<PortalResponse>("/api/billing/portal", {
    method: "POST",
  });
  window.location.href = data.url;
}
