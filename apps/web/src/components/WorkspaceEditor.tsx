import Editor from "@monaco-editor/react";
import { useRef, useState } from "react";
import { Group, Panel, Separator } from "react-resizable-panels";
import type { CodeRunResponse, Workspace, WorkspaceFile } from "@interview-bot/shared";
import { runWorkspace } from "../lib/api";

export type WorkspaceEditorProps = {
  workspace: Workspace;
  onFilesChange?: (files: WorkspaceFile[]) => void;
};

function inferLanguage(path: string): string {
  const ext = path.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "ts" || ext === "tsx") return "typescript";
  if (ext === "js" || ext === "jsx") return "javascript";
  if (ext === "json") return "json";
  if (ext === "md") return "markdown";
  return "plaintext";
}

export default function WorkspaceEditor({ workspace, onFilesChange }: WorkspaceEditorProps) {
  const [files, setFiles] = useState<WorkspaceFile[]>(workspace.files);
  const [activeIndex, setActiveIndex] = useState(() => {
    if (workspace.entryPath) {
      const idx = workspace.files.findIndex((f) => f.path === workspace.entryPath);
      return idx >= 0 ? idx : 0;
    }
    return 0;
  });
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<CodeRunResponse | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const runInFlightRef = useRef(false);

  const activeFile = files[activeIndex];

  function handleCodeChange(value: string | undefined) {
    if (!activeFile || activeFile.readOnly) return;
    const next = files.map((f, i) =>
      i === activeIndex ? { ...f, content: value ?? "" } : f,
    );
    setFiles(next);
    onFilesChange?.(next);
  }

  async function handleRun() {
    if (runInFlightRef.current || running) return;
    runInFlightRef.current = true;
    setRunning(true);
    setRunError(null);
    setOutput(null);
    try {
      const body: Parameters<typeof runWorkspace>[0] = {
        files,
        runMode: workspace.runMode,
        sandbox: workspace.sandbox,
      };
      if (workspace.entryPath) {
        body.entryPath = workspace.entryPath;
      }
      const result = await runWorkspace(body);
      setOutput(result);
    } catch (err) {
      setRunError(err instanceof Error ? err.message : "Failed to run workspace");
    } finally {
      runInFlightRef.current = false;
      setRunning(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      {/* Tab bar */}
      <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50">
        <div className="flex min-w-0 overflow-x-auto">
          {files.map((file, idx) => (
            <button
              key={file.path}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`flex shrink-0 items-center gap-1.5 border-r border-gray-200 px-3 py-2 text-xs font-medium transition-colors ${
                idx === activeIndex
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-500 hover:bg-gray-100 hover:text-gray-700"
              }`}
            >
              <span className="max-w-[140px] truncate">{file.path}</span>
              {file.readOnly && (
                <span className="rounded bg-gray-200 px-1 py-0.5 text-[10px] text-gray-500">
                  ro
                </span>
              )}
            </button>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2 px-3 py-1.5">
          {activeFile?.readOnly && (
            <span className="text-xs text-amber-600">read-only</span>
          )}
          <button
            type="button"
            onClick={() => void handleRun()}
            disabled={running}
            className="rounded bg-green-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
          >
            {running ? "Running..." : (workspace.runLabel ?? "Run")}
          </button>
        </div>
      </div>

      <Group orientation="vertical" className="min-h-0 flex-1">
        {/* Monaco editor */}
        <Panel defaultSize={70} minSize={20}>
          {activeFile ? (
            <Editor
              height="100%"
              language={inferLanguage(activeFile.path)}
              value={activeFile.content}
              onChange={handleCodeChange}
              theme="vs-dark"
              options={{
                minimap: { enabled: false },
                fontSize: 14,
                scrollBeyondLastLine: false,
                automaticLayout: true,
                readOnly: activeFile.readOnly === true,
                wordWrap: "on",
              }}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-gray-500">
              No file selected
            </div>
          )}
        </Panel>

        <Separator className="h-1.5 cursor-row-resize bg-gray-700 transition-colors hover:bg-blue-500" />

        {/* Console output */}
        <Panel defaultSize={30} minSize={10}>
          <div className="h-full flex flex-col bg-gray-900">
            <div className="border-b border-gray-700 px-3 py-1.5 text-xs font-medium uppercase tracking-wide text-gray-400">
              Console Output
            </div>
            <div className="min-h-0 flex-1 overflow-auto p-3 font-mono text-sm text-green-400">
              {runError && <p className="text-red-400">{runError}</p>}
              {output && (
                <>
                  {output.stdout && (
                    <pre className="whitespace-pre-wrap">{output.stdout}</pre>
                  )}
                  {output.stderr && (
                    <pre className="whitespace-pre-wrap text-red-400">{output.stderr}</pre>
                  )}
                  {!output.stdout && !output.stderr && (
                    <span className="text-gray-500">(no output)</span>
                  )}
                  <p className="mt-2 text-xs text-gray-500">
                    {output.durationMs}ms
                    {output.timedOut && " · Timed out"}
                  </p>
                </>
              )}
              {!runError && !output && (
                <span className="text-gray-500">
                  Run your code to see output here.
                </span>
              )}
            </div>
          </div>
        </Panel>
      </Group>
    </div>
  );
}
