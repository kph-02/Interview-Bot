import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import type {
  BuiltinInterviewSummary,
  CreateInterview,
  InterviewTemplate,
  Level,
} from "@interview-bot/shared";
import {
  createInterview,
  deleteTemplate,
  listBuiltins,
  listTemplates,
  saveTemplate,
  startBuiltin,
  startFromTemplate,
} from "../lib/api";
import Badge from "../components/Badge";
import TagInput from "../components/TagInput";

const LEVELS: Level[] = ["Junior", "Mid", "Senior", "Staff", "Principal"];

const DEFAULT_FORM: CreateInterview = {
  title: "",
  company: "",
  role: "",
  level: "Mid",
  durationMinutes: 60,
  description: "",
  focusAreas: [],
  evaluationCategories: [],
};

const EVAL_HINTS =
  "Examples: Communication, Problem Solving, System Design, Coding Ability, Leadership, Debugging";

export default function CreateInterviewScreen() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<CreateInterview>(DEFAULT_FORM);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [startingId, setStartingId] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: createInterview,
    onSuccess: (data) => {
      navigate(`/interview/${data.interview.id}`);
    },
  });

  const templatesQuery = useQuery({
    queryKey: ["templates"],
    queryFn: listTemplates,
  });

  const saveTemplateMutation = useMutation({
    mutationFn: saveTemplate,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["templates"] });
    },
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: deleteTemplate,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["templates"] });
    },
  });

  const startTemplateMutation = useMutation({
    mutationFn: startFromTemplate,
    onSuccess: (data) => {
      navigate(`/interview/${data.interview.id}`);
    },
    onSettled: () => setStartingId(null),
  });

  function updateField<K extends keyof CreateInterview>(
    key: K,
    value: CreateInterview[K],
  ) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function loadTemplate(tpl: InterviewTemplate) {
    setForm({
      title: tpl.title,
      company: tpl.company,
      role: tpl.role,
      level: tpl.level,
      durationMinutes: tpl.durationMinutes,
      description: tpl.description,
      focusAreas: tpl.focusAreas,
      evaluationCategories: tpl.evaluationCategories,
    });
    setValidationError(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleSaveAsType() {
    const err = validate();
    if (err) {
      setValidationError(err);
      return;
    }
    setValidationError(null);
    const name = window.prompt(
      "Name this interview type:",
      form.title || `${form.role} @ ${form.company}`,
    );
    if (!name || !name.trim()) return;
    saveTemplateMutation.mutate({ ...form, name: name.trim() });
  }

  function validate(): string | null {
    if (!form.title.trim()) return "Interview title is required.";
    if (!form.company.trim()) return "Company name is required.";
    if (!form.role.trim()) return "Role is required.";
    if (!form.description.trim()) return "Interview description is required.";
    if (form.durationMinutes <= 0) return "Duration must be a positive number.";
    if (form.evaluationCategories.length === 0) {
      return "Add at least one evaluation category.";
    }
    return null;
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const err = validate();
    if (err) {
      setValidationError(err);
      return;
    }
    setValidationError(null);
    mutation.mutate(form);
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold text-gray-900">Create Interview</h1>

      <NotionOnsitePanel />

      <SavedTypesPanel
        templates={templatesQuery.data ?? []}
        isLoading={templatesQuery.isLoading}
        startingId={startingId}
        startPending={startTemplateMutation.isPending}
        onLoad={loadTemplate}
        onStart={(id) => {
          setStartingId(id);
          startTemplateMutation.mutate(id);
        }}
        onDelete={(id) => {
          if (window.confirm("Delete this interview type?")) {
            deleteTemplateMutation.mutate(id);
          }
        }}
      />

      {startTemplateMutation.error && (
        <p className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {startTemplateMutation.error instanceof Error
            ? startTemplateMutation.error.message
            : "Failed to start interview from type"}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <Field label="Interview Title" required>
          <input
            type="text"
            value={form.title}
            onChange={(e) => updateField("title", e.target.value)}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            placeholder="e.g. Senior Backend Engineer Loop"
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Company Name" required>
            <input
              type="text"
              value={form.company}
              onChange={(e) => updateField("company", e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              placeholder="e.g. Acme Corp"
            />
          </Field>

          <Field label="Role" required>
            <input
              type="text"
              value={form.role}
              onChange={(e) => updateField("role", e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              placeholder="e.g. Software Engineer"
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Level" required>
            <select
              value={form.level}
              onChange={(e) => updateField("level", e.target.value as Level)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            >
              {LEVELS.map((level) => (
                <option key={level} value={level}>
                  {level}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Duration (minutes)" required>
            <input
              type="number"
              min={15}
              max={180}
              value={form.durationMinutes}
              onChange={(e) =>
                updateField("durationMinutes", parseInt(e.target.value, 10) || 0)
              }
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
          </Field>
        </div>

        <Field label="Interview Description" required>
          <textarea
            value={form.description}
            onChange={(e) => updateField("description", e.target.value)}
            rows={6}
            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            placeholder="Describe the role, tech stack, expectations, interview format, company context, and desired difficulty..."
          />
        </Field>

        <Field label="Technical Focus Areas">
          <TagInput
            tags={form.focusAreas}
            onChange={(tags) => updateField("focusAreas", tags)}
            placeholder="Type a focus area and press Enter"
          />
        </Field>

        <Field label="Evaluation Categories" required>
          <TagInput
            tags={form.evaluationCategories}
            onChange={(tags) => updateField("evaluationCategories", tags)}
            placeholder="Add a category and press Enter"
            hint={EVAL_HINTS}
          />
        </Field>

        {(validationError || mutation.error) && (
          <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {validationError ??
              (mutation.error instanceof Error
                ? mutation.error.message
                : "Failed to create interview")}
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row">
          <button
            type="submit"
            disabled={mutation.isPending}
            className="flex-1 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {mutation.isPending ? "Generating interview..." : "Generate Interview"}
          </button>
          <button
            type="button"
            onClick={handleSaveAsType}
            disabled={saveTemplateMutation.isPending}
            className="rounded-md border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            title="Save the current form as a reusable interview type"
          >
            {saveTemplateMutation.isPending ? "Saving..." : "Save as Type"}
          </button>
        </div>
        {saveTemplateMutation.isSuccess && (
          <p className="text-sm text-green-700">Interview type saved.</p>
        )}
      </form>
    </div>
  );
}

const FORMAT_LABELS: Record<BuiltinInterviewSummary["format"], string> = {
  generic: "Generic",
  coding: "Coding",
  llm_prompting: "LLM Prompting",
  debugging: "Debugging",
};

function NotionOnsitePanel() {
  const navigate = useNavigate();
  const builtinsQuery = useQuery({
    queryKey: ["builtins"],
    queryFn: listBuiltins,
  });

  const startMutation = useMutation({
    mutationFn: startBuiltin,
    onSuccess: (data) => {
      navigate(`/interview/${data.interview.id}`);
    },
  });

  // Track which card's start button was clicked
  const [startingKey, setStartingKey] = useState<string | null>(null);

  return (
    <section className="mb-6 rounded-lg border border-purple-200 bg-purple-50 p-4">
      <div className="mb-3 flex items-center gap-2">
        <h2 className="text-sm font-semibold text-purple-900">
          Notion Technical Onsite
        </h2>
        <span className="rounded-full bg-purple-100 px-2 py-0.5 text-xs font-medium text-purple-700">
          Built-in rounds
        </span>
      </div>
      <p className="mb-4 text-xs text-purple-700">
        Practice the full Notion technical onsite loop — voice-first with real
        multi-file workspaces.
      </p>

      {builtinsQuery.isLoading && (
        <p className="py-2 text-sm text-purple-600">Loading rounds…</p>
      )}
      {builtinsQuery.error && (
        <p className="py-2 text-sm text-red-600">
          {builtinsQuery.error instanceof Error
            ? builtinsQuery.error.message
            : "Failed to load built-in rounds"}
        </p>
      )}

      {startMutation.error && (
        <p className="mb-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {startMutation.error instanceof Error
            ? startMutation.error.message
            : "Failed to start interview"}
        </p>
      )}

      {builtinsQuery.data && builtinsQuery.data.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {builtinsQuery.data.map((builtin) => {
            const isStarting =
              startingKey === builtin.key && startMutation.isPending;
            return (
              <li
                key={builtin.key}
                className="flex flex-col justify-between rounded-lg border border-purple-200 bg-white p-4 shadow-sm"
              >
                <div className="mb-3">
                  <div className="mb-1 flex items-center gap-2">
                    <span className="text-sm font-semibold text-gray-900">
                      {builtin.title}
                    </span>
                    <Badge variant="neutral" size="sm">
                      {FORMAT_LABELS[builtin.format]}
                    </Badge>
                  </div>
                  <p className="mb-1 text-xs text-gray-500">
                    {builtin.role} · {builtin.level} · {builtin.durationMinutes}m
                  </p>
                  <p className="text-xs text-gray-600">{builtin.blurb}</p>
                </div>
                <button
                  type="button"
                  disabled={isStarting || startMutation.isPending}
                  onClick={() => {
                    setStartingKey(builtin.key);
                    startMutation.mutate(builtin.key);
                  }}
                  className="w-full rounded-md bg-purple-600 px-3 py-2 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50"
                >
                  {isStarting ? "Starting…" : "Start"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function SavedTypesPanel({
  templates,
  isLoading,
  startingId,
  startPending,
  onLoad,
  onStart,
  onDelete,
}: {
  templates: InterviewTemplate[];
  isLoading: boolean;
  startingId: string | null;
  startPending: boolean;
  onLoad: (tpl: InterviewTemplate) => void;
  onStart: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  return (
    <section className="mb-6 rounded-lg border border-gray-200 bg-white p-4">
      <div className="mb-1 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-gray-900">
          Saved Interview Types
        </h2>
        <span className="text-xs text-gray-400">
          Reuse a saved config — load it to edit, or start a fresh interview.
        </span>
      </div>

      {isLoading ? (
        <p className="py-2 text-sm text-gray-500">Loading…</p>
      ) : templates.length === 0 ? (
        <p className="py-2 text-sm text-gray-500">
          No saved types yet. Fill the form below and click “Save as Type”.
        </p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {templates.map((tpl) => {
            const starting = startingId === tpl.id;
            return (
              <li
                key={tpl.id}
                className="flex items-center justify-between gap-3 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-gray-900">
                    {tpl.name}
                  </p>
                  <p className="truncate text-xs text-gray-500">
                    {tpl.role} @ {tpl.company} · {tpl.level} ·{" "}
                    {tpl.durationMinutes}m
                    {tpl.focusAreas.length > 0 &&
                      ` · ${tpl.focusAreas.join(", ")}`}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  <button
                    type="button"
                    onClick={() => onLoad(tpl)}
                    className="rounded border border-gray-300 px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
                  >
                    Load
                  </button>
                  <button
                    type="button"
                    onClick={() => onStart(tpl.id)}
                    disabled={starting || startPending}
                    className="rounded bg-blue-600 px-2 py-1 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {starting ? "Starting…" : "Start"}
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(tpl.id)}
                    className="rounded border border-red-200 px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                    aria-label={`Delete ${tpl.name}`}
                  >
                    ✕
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
    </label>
  );
}
