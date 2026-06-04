import Editor from "@monaco-editor/react";
import { useRef, useState } from "react";
import type { CodeRunResponse } from "@interview-bot/shared";
import { runCode } from "../lib/api";

export type EditorLanguage = "typescript" | "javascript";

type CodeEditorProps = {
  language: EditorLanguage;
  code: string;
  onLanguageChange: (language: EditorLanguage) => void;
  onCodeChange: (code: string) => void;
};

export default function CodeEditor({
  language,
  code,
  onLanguageChange,
  onCodeChange,
}: CodeEditorProps) {
  const [running, setRunning] = useState(false);
  const [output, setOutput] = useState<CodeRunResponse | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const runInFlightRef = useRef(false);

  async function handleRun() {
    if (runInFlightRef.current || running) return;
    runInFlightRef.current = true;
    setRunning(true);
    setRunError(null);
    try {
      const result = await runCode({ language, code });
      setOutput(result);
    } catch (err) {
      setRunError(err instanceof Error ? err.message : "Failed to run code");
      setOutput(null);
    } finally {
      runInFlightRef.current = false;
      setRunning(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-gray-200 bg-gray-50 px-3 py-2">
        <label className="flex items-center gap-2 text-sm">
          <span className="font-medium text-gray-700">Language</span>
          <select
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as EditorLanguage)}
            className="rounded border border-gray-300 px-2 py-1 text-sm"
          >
            <option value="typescript">TypeScript</option>
            <option value="javascript">JavaScript</option>
          </select>
        </label>
        <button
          type="button"
          onClick={handleRun}
          disabled={running}
          className="rounded bg-green-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50"
        >
          {running ? "Running..." : "Run"}
        </button>
      </div>

      <div className="min-h-0 flex-1">
        <Editor
          height="100%"
          language={language}
          value={code}
          onChange={(value) => onCodeChange(value ?? "")}
          theme="vs-dark"
          options={{
            minimap: { enabled: false },
            fontSize: 14,
            scrollBeyondLastLine: false,
            automaticLayout: true,
          }}
        />
      </div>

      <div className="border-t border-gray-200 bg-gray-900">
        <div className="border-b border-gray-700 px-3 py-1.5 text-xs font-medium uppercase tracking-wide text-gray-400">
          Console Output
        </div>
        <div className="max-h-48 overflow-auto p-3 font-mono text-sm text-green-400">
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
            <span className="text-gray-500">Run your code to see output here.</span>
          )}
        </div>
      </div>
    </div>
  );
}
