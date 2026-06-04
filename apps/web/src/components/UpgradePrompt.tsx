import { Link } from "react-router-dom";
import { ApiError } from "../lib/api";

const DEFAULT_MESSAGES: Record<string, string> = {
  QUOTA_EXCEEDED:
    "You've reached the free plan's monthly interview limit. Upgrade to Pro for unlimited interviews.",
  UPGRADE_REQUIRED: "Voice interviews are a Pro feature. Upgrade to unlock them.",
};

/**
 * Returns the upgrade-required ApiError if the given error is one, else null.
 * Lets screens cheaply branch on a 402 without re-checking status/code.
 */
export function asUpgradeError(error: unknown): ApiError | null {
  return error instanceof ApiError && error.isUpgradeRequired ? error : null;
}

type UpgradePromptProps = {
  error?: ApiError | null;
  /** Override the message (used when there is no ApiError to read from). */
  message?: string;
  className?: string;
};

export default function UpgradePrompt({
  error,
  message,
  className = "",
}: UpgradePromptProps) {
  const code = error?.code;
  const text =
    message ??
    (code && DEFAULT_MESSAGES[code]) ??
    error?.message ??
    "Upgrade to Pro to continue.";

  return (
    <div
      role="alert"
      className={`flex flex-col gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      <div className="flex items-start gap-2">
        <span aria-hidden className="text-lg leading-none">
          ⚡
        </span>
        <p className="text-sm text-amber-900">{text}</p>
      </div>
      <Link
        to="/billing"
        className="shrink-0 rounded-md bg-amber-600 px-3 py-1.5 text-center text-sm font-medium text-white hover:bg-amber-700"
      >
        Upgrade to Pro
      </Link>
    </div>
  );
}
