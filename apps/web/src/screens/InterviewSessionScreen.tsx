import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Group, Panel, Separator } from "react-resizable-panels";
import type { ChatMessage, InterviewWithSessionResponse, WorkspaceFile } from "@interview-bot/shared";
import CodeEditor, { type EditorLanguage } from "../components/CodeEditor";
import WorkspaceEditor from "../components/WorkspaceEditor";
import VoiceInterview from "../components/VoiceInterview";
import InterviewTimer from "../components/InterviewTimer";
import { chatInterview, finishInterview, getInterview } from "../lib/api";
import type { VoiceTranscriptEntry } from "../hooks/useRealtimeVoice";

/** Survives React StrictMode remount so auto-seed fires once per interview id. */
const autoSeedClaimed = new Set<string>();

export default function InterviewSessionScreen() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [challengeOpen, setChallengeOpen] = useState(false);
  const [textFallbackOpen, setTextFallbackOpen] = useState(false);
  const [language, setLanguage] = useState<EditorLanguage>("typescript");
  const [codeBuffers, setCodeBuffers] = useState<Record<EditorLanguage, string>>({
    typescript: "",
    javascript: "",
  });
  const [editedLanguages, setEditedLanguages] = useState<
    Record<EditorLanguage, boolean>
  >({
    typescript: false,
    javascript: false,
  });
  // Workspace file state for multi-file interviews
  const [workspaceFiles, setWorkspaceFiles] = useState<WorkspaceFile[] | null>(null);
  // Voice transcript state — updated via onTranscriptChange callback from VoiceInterview
  const [voiceTranscript, setVoiceTranscript] = useState<VoiceTranscriptEntry[]>([]);

  const seedGuardRef = useRef<string | null>(null);
  const finishClaimedRef = useRef(false);
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["interview", id],
    queryFn: () => getInterview(id!),
    enabled: !!id,
  });

  useEffect(() => {
    finishClaimedRef.current = false;
  }, [id]);

  useEffect(() => {
    if (!data?.interview.codingChallenge) return;
    const starter = data.interview.codingChallenge.starterCode;
    setCodeBuffers((prev) => ({
      typescript: prev.typescript || starter.typescript,
      javascript: prev.javascript || starter.javascript,
    }));
  }, [data?.interview.codingChallenge]);

  // Seed workspace files from interview when first loaded
  useEffect(() => {
    if (data?.interview.workspace && workspaceFiles === null) {
      setWorkspaceFiles(data.interview.workspace.files);
    }
  }, [data?.interview.workspace, workspaceFiles]);

  const chatMutation = useMutation({
    mutationFn: (msgs: ChatMessage[]) => chatInterview(id!, msgs),
    onSuccess: (response) => {
      setMessages(response.messages);
    },
  });

  useEffect(() => {
    if (!data || !id) return;

    const existingTranscript = data.session?.transcript ?? [];
    if (existingTranscript.length > 0) {
      if (messages.length === 0) {
        setMessages(existingTranscript);
      }
      autoSeedClaimed.add(id);
      seedGuardRef.current = id;
      return;
    }

    if (messages.length > 0) return;
    if (autoSeedClaimed.has(id) || seedGuardRef.current === id) return;
    if (chatMutation.isPending) return;

    autoSeedClaimed.add(id);
    seedGuardRef.current = id;
    chatMutation.mutate([
      { role: "candidate", content: "Hi, I'm ready to start the interview." },
    ]);
  }, [data, id]);

  function buildReviewTranscript(): ChatMessage[] {
    const voiceMsgs: ChatMessage[] = voiceTranscript
      .filter((e) => e.content.trim().length > 0)
      .map((e) => ({ role: e.role, content: e.content }));
    return [...messages, ...voiceMsgs];
  }

  const finishMutation = useMutation({
    mutationFn: () => {
      const reviewTranscript = buildReviewTranscript();
      const workspace = data?.interview.workspace;
      if (workspace) {
        // Serialize workspace files into a single concatenated string
        const currentFiles = workspaceFiles ?? workspace.files;
        const code = currentFiles
          .map((f) => `// ===== ${f.path} =====\n${f.content}`)
          .join("\n\n");
        return finishInterview(id!, {
          transcript: reviewTranscript,
          code,
          language: "typescript",
        });
      }
      return finishInterview(id!, {
        transcript: reviewTranscript,
        code: codeBuffers[language],
        language,
      });
    },
    onSuccess: (response) => {
      const reviewTranscript = buildReviewTranscript();
      queryClient.setQueryData<InterviewWithSessionResponse>(
        ["interview", id],
        (cached) => {
          if (!cached) return cached;
          const session = cached.session;
          return {
            ...cached,
            session: session
              ? {
                  ...session,
                  transcript: reviewTranscript,
                  review: response.review,
                  completedAt: new Date().toISOString(),
                }
              : {
                  id: response.sessionId,
                  transcript: reviewTranscript,
                  codeSubmission: codeBuffers[language],
                  review: response.review,
                  completedAt: new Date().toISOString(),
                },
          };
        },
      );
      navigate(`/interview/${id}/review`);
    },
    onError: () => {
      finishClaimedRef.current = false;
    },
  });

  function handleFinish() {
    if (finishMutation.isPending || finishClaimedRef.current) return;
    finishClaimedRef.current = true;
    finishMutation.mutate();
  }

  function handleLanguageChange(next: EditorLanguage) {
    if (next !== language && data?.interview.codingChallenge && !editedLanguages[next]) {
      setCodeBuffers((prev) => ({
        ...prev,
        [next]: data.interview.codingChallenge.starterCode[next],
      }));
    }
    setLanguage(next);
  }

  function handleCodeChange(code: string) {
    setCodeBuffers((prev) => ({ ...prev, [language]: code }));
    setEditedLanguages((prev) => ({ ...prev, [language]: true }));
  }

  function sendMessage(e?: FormEvent) {
    e?.preventDefault();
    const content = input.trim();
    if (!content || chatMutation.isPending) return;

    const nextMessages: ChatMessage[] = [
      ...messages,
      { role: "candidate", content, ts: Date.now() },
    ];
    setMessages(nextMessages);
    setInput("");
    chatMutation.mutate(nextMessages);
  }

  if (isLoading) {
    return <p className="p-8 text-gray-600">Loading interview...</p>;
  }

  if (error || !data) {
    return (
      <div className="p-8">
        <p className="text-red-600">
          {error instanceof Error ? error.message : "Interview not found."}
        </p>
        <Link to="/" className="mt-4 inline-block text-blue-600 hover:underline">
          Start new interview
        </Link>
      </div>
    );
  }

  const challenge = data.interview.codingChallenge;
  const workspace = data.interview.workspace;

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-gray-200 bg-white px-4 py-2">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">{data.interview.title}</h1>
          <p className="text-sm text-gray-500">
            {data.interview.company} · {data.interview.role} · {data.interview.level}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <InterviewTimer
            key={id}
            interviewId={id!}
            durationMinutes={data.interview.durationMinutes}
          />
          <button
            type="button"
            onClick={handleFinish}
            disabled={finishMutation.isPending}
            className="rounded-md bg-orange-600 px-4 py-2 text-sm font-medium text-white hover:bg-orange-700 disabled:opacity-50"
          >
            {finishMutation.isPending ? "Generating review..." : "Finish Interview"}
          </button>
        </div>
      </div>

      {finishMutation.error && (
        <p className="border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {finishMutation.error instanceof Error
            ? finishMutation.error.message
            : "Failed to finish interview"}
        </p>
      )}

      <Group orientation="horizontal" className="min-h-0 flex-1">
        {/* LEFT PANE — voice primary + collapsible text fallback */}
        <Panel defaultSize={42} minSize={22}>
        <div className="flex h-full min-h-0 flex-col overflow-y-auto">

          {/* VOICE SECTION — prominent, focal point */}
          <div className="bg-gradient-to-b from-purple-50 to-white border-b border-purple-100 p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-purple-600">
              Voice Interview — talk to your interviewer
            </p>
            <VoiceInterview interviewId={id!} onTranscriptChange={setVoiceTranscript} />
          </div>

          {/* PROBLEM STATEMENT — collapsible */}
          {challenge && (
            <div className="border-b border-gray-200 bg-white">
              <button
                type="button"
                onClick={() => setChallengeOpen((o) => !o)}
                className="flex w-full items-center justify-between px-4 py-2 text-left text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                <span>
                  {challenge.title ? `Task: ${challenge.title}` : "Task / Problem Statement"}
                </span>
                <span>{challengeOpen ? "▼" : "▶"}</span>
              </button>
              {challengeOpen && (
                <div className="max-h-52 overflow-y-auto border-t border-gray-100 px-4 py-3 text-sm text-gray-700">
                  <p className="whitespace-pre-wrap">{challenge.prompt}</p>
                  {challenge.examples && challenge.examples.length > 0 && (
                    <div className="mt-3">
                      <p className="font-medium">Examples</p>
                      <ul className="mt-1 list-inside list-disc">
                        {challenge.examples.map((ex, i) => (
                          <li key={i}>{ex}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {challenge.constraints && challenge.constraints.length > 0 && (
                    <div className="mt-3">
                      <p className="font-medium">Constraints</p>
                      <ul className="mt-1 list-inside list-disc">
                        {challenge.constraints.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TEXT FALLBACK — collapsed by default */}
          <div className="border-b border-gray-200 bg-white">
            <button
              type="button"
              onClick={() => setTextFallbackOpen((o) => !o)}
              className="flex w-full items-center justify-between px-4 py-2 text-left text-sm font-medium text-gray-500 hover:bg-gray-50"
            >
              <span>Text fallback (if voice isn&apos;t available)</span>
              <span className="text-xs">{textFallbackOpen ? "▼ hide" : "▶ show"}</span>
            </button>

            {textFallbackOpen && (
              <div className="flex flex-col border-t border-gray-100">
                {/* Message list */}
                <div className="min-h-0 max-h-72 overflow-y-auto p-4">
                  {messages.map((msg, i) => (
                    <div
                      key={`${msg.role}-${i}-${msg.ts ?? i}`}
                      className={`mb-3 flex ${msg.role === "candidate" ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${
                          msg.role === "candidate"
                            ? "bg-blue-600 text-white"
                            : msg.role === "interviewer"
                              ? "bg-gray-100 text-gray-900"
                              : "bg-yellow-50 text-yellow-900"
                        }`}
                      >
                        <p className="mb-0.5 text-xs font-medium opacity-70">
                          {msg.role === "candidate"
                            ? "You"
                            : msg.role === "interviewer"
                              ? "Interviewer"
                              : "System"}
                        </p>
                        <p className="whitespace-pre-wrap">{msg.content}</p>
                      </div>
                    </div>
                  ))}
                  {chatMutation.isPending && (
                    <p className="text-sm italic text-gray-500">Interviewer is typing...</p>
                  )}
                </div>

                {/* Text input */}
                <form onSubmit={sendMessage} className="border-t border-gray-200 p-3">
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder="Type your response..."
                      className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
                      disabled={chatMutation.isPending}
                    />
                    <button
                      type="submit"
                      disabled={chatMutation.isPending || !input.trim()}
                      className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      Send
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </div>
        </Panel>

        <Separator className="w-1.5 cursor-col-resize bg-gray-200 transition-colors hover:bg-blue-400" />

        {/* RIGHT PANE — workspace or single-file editor */}
        <Panel defaultSize={58} minSize={25}>
        <div className="h-full min-h-0">
          {workspace ? (
            <WorkspaceEditor
              workspace={workspace}
              onFilesChange={setWorkspaceFiles}
            />
          ) : (
            <CodeEditor
              language={language}
              code={codeBuffers[language]}
              onLanguageChange={handleLanguageChange}
              onCodeChange={handleCodeChange}
            />
          )}
        </div>
        </Panel>
      </Group>
    </div>
  );
}
