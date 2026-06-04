import { useRealtimeVoice } from "../hooks/useRealtimeVoice";
import UpgradePrompt, { asUpgradeError } from "./UpgradePrompt";

type VoiceInterviewProps = {
  interviewId: string;
};

function formatVoiceError(error: unknown): string {
  const message =
    error instanceof Error ? error.message : "Failed to start voice interview";
  if (message.includes("OPENAI") || message.includes("400")) {
    return "Voice interview unavailable — OpenAI API key not configured on the server.";
  }
  if (message.includes("Permission") || message.includes("NotAllowed")) {
    return "Microphone permission denied. Text chat still works.";
  }
  return message;
}

export default function VoiceInterview({ interviewId }: VoiceInterviewProps) {
  const { status, error, transcript, start, stop, isActive } =
    useRealtimeVoice(interviewId);
  const upgradeErr = asUpgradeError(error);

  return (
    <div className="border-b border-gray-200 bg-gray-50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        {!isActive ? (
          <button
            type="button"
            onClick={() => void start()}
            disabled={status === "connecting"}
            className="rounded bg-purple-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50"
          >
            {status === "connecting" ? "Connecting..." : "Start Voice Interview"}
          </button>
        ) : (
          <button
            type="button"
            onClick={stop}
            className="rounded bg-red-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-700"
          >
            Stop Voice
          </button>
        )}
        {status === "connected" && (
          <span className="text-xs text-green-600">Voice connected</span>
        )}
      </div>

      {upgradeErr ? (
        <UpgradePrompt error={upgradeErr} className="mt-2" />
      ) : error != null ? (
        <p className="mt-2 rounded border border-red-200 bg-red-50 px-2 py-1 text-sm text-red-700">
          {formatVoiceError(error)}
        </p>
      ) : null}

      {transcript.length > 0 && (
        <div className="mt-3 max-h-32 overflow-y-auto rounded border border-gray-200 bg-white p-2">
          <p className="mb-1 text-xs font-medium text-gray-500">Voice transcript</p>
          {transcript.map((entry) => (
            <p key={entry.id} className="text-sm">
              <span
                className={
                  entry.role === "interviewer" ? "font-medium text-blue-700" : "text-gray-700"
                }
              >
                {entry.role === "interviewer" ? "Interviewer" : "You"}:
              </span>{" "}
              <span className={entry.partial ? "italic text-gray-500" : ""}>
                {entry.content}
              </span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
}
