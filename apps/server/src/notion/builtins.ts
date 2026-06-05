import type { NotionBuiltin } from "./types.js";

/** Populated by the Notion content layer. Keep this list as the single source of built-ins. */
export const NOTION_BUILTINS: NotionBuiltin[] = [
  // ─────────────────────────────────────────────────────────────────────────────
  // (1) Nested TODO List
  // ─────────────────────────────────────────────────────────────────────────────
  {
    key: "notion-coding-todo",
    format: "coding",
    title: "Nested TODO List",
    company: "Notion",
    role: "New Grad Software Engineer",
    level: "Junior",
    durationMinutes: 60,
    blurb: "Design an OOP nested task manager supporting recursive completion and pretty-print.",
    description:
      "In this round you will design and implement a nested TODO list in TypeScript. " +
      "Think out loud as you work — clarify assumptions, explain tradeoffs, and narrate your approach. " +
      "The problem intentionally builds on itself; the interviewer will guide you through extensions. " +
      "Focus on clean, correct OOP and recursion rather than raw speed.",
    focusAreas: ["OOP design", "Recursion", "Edge-case handling", "Incremental design"],
    evaluationCategories: [
      "Problem Understanding & Clarification",
      "Approach & Tradeoffs",
      "Code Quality",
      "Testing & Edge Cases",
      "Technical Communication",
    ],
    interviewPlan: {
      overview:
        "A 60-minute live coding session exploring nested data structures and recursive algorithms. " +
        "Starts with a core OOP design, then extends the system with progressively harder sub-problems.",
      phases: [
        {
          name: "Clarification & Problem Scoping",
          durationMinutes: 8,
          goals: [
            "Confirm understanding of TODO item structure (title, status, subtasks).",
            "Clarify what 'display' means (indentation depth).",
            "Ask about edge cases: max nesting depth, empty lists, duplicate titles.",
          ],
        },
        {
          name: "Approach & Design Commit",
          durationMinutes: 7,
          goals: [
            "Sketch the data structure (class vs interface).",
            "Articulate recursive approach for markComplete and display.",
            "State tradeoffs (OOP vs functional, array vs map for subtasks).",
          ],
        },
        {
          name: "Core Implementation",
          durationMinutes: 20,
          goals: [
            "Implement TODOItem with id, title, completed, subtasks.",
            "Implement TODOList.addTask and TODOList.addSubtask.",
            "Implement recursive markComplete (cascades to all subtasks).",
            "Implement display with depth-based indentation.",
          ],
        },
        {
          name: "Testing & Edge Cases",
          durationMinutes: 10,
          goals: [
            "Verify assertions pass: empty list, no subtasks, deep nesting.",
            "Probe marking an already-completed task.",
            "Test display output for multi-level nesting.",
          ],
        },
        {
          name: "Extensions (Progressive)",
          durationMinutes: 15,
          goals: [
            "Introduce extensions one at a time per interviewer brief.",
            "Evaluate adaptability and clean incremental design.",
            "Discuss approach before coding each extension.",
          ],
        },
      ],
      followUpQuestions: [
        "How would you look up a task by ID efficiently in a large tree?",
        "What happens if you un-complete a parent — should subtasks revert?",
        "How would you move a subtask under a different parent?",
        "Can you compute the completion percentage of a subtree?",
        "How would you serialize/deserialize this structure to JSON?",
      ],
      rubric: [
        {
          category: "Problem Understanding & Clarification",
          criteria: [
            "Asks meaningful questions before coding (nesting depth, duplicate ids, etc.).",
            "Demonstrates understanding of recursive structure.",
            "Identifies the cascading-complete constraint without prompting.",
          ],
        },
        {
          category: "Approach & Tradeoffs",
          criteria: [
            "Articulates why recursion fits the tree structure.",
            "Discusses tradeoffs: array vs map for subtasks, id strategy.",
            "Plans the interface before writing code.",
          ],
        },
        {
          category: "Code Quality",
          criteria: [
            "Clean class/interface design, no unnecessary coupling.",
            "Recursive markComplete is correct and concise.",
            "display produces readable, properly indented output.",
          ],
        },
        {
          category: "Testing & Edge Cases",
          criteria: [
            "Proactively tests empty list, deep nesting, already-complete.",
            "Assertions pass after implementation.",
            "Considers marking a subtask independently vs. via parent.",
          ],
        },
        {
          category: "Technical Communication",
          criteria: [
            "Narrates reasoning while coding.",
            "Explains design decisions without prompting.",
            "Responds clearly to follow-up extensions.",
          ],
        },
      ],
    },
    codingChallenge: {
      title: "Nested TODO List",
      prompt:
        "Design and implement a system for managing a TODO list that supports nested TODO items.\n\n" +
        "Each TODO item has:\n" +
        "- A title (string)\n" +
        "- A status (completed or not)\n" +
        "- The ability to contain subtasks (which are also TODO items)\n" +
        "- A method to mark a task complete, which automatically marks ALL its subtasks complete\n" +
        "- A method to display the entire list in a readable, hierarchical format\n\n" +
        "Implement the following operations:\n" +
        "1. Add a task to the main list\n" +
        "2. Add a subtask to an existing task\n" +
        "3. Mark a task (or subtask) complete — this must cascade to all descendants\n\n" +
        "Think out loud, clarify assumptions, and feel free to ask questions before coding.",
      starterCode: {
        typescript: `import assert from "node:assert";

// ─── Types ────────────────────────────────────────────────────────────────────

interface TODOItem {
  id: string;
  title: string;
  completed: boolean;
  subtasks: TODOItem[];
}

// ─── TODOList ─────────────────────────────────────────────────────────────────

class TODOList {
  private tasks: TODOItem[] = [];

  /** Add a top-level task. Returns the new item. */
  addTask(title: string): TODOItem {
    // TODO: implement
    throw new Error("Not implemented");
  }

  /** Add a subtask under the task with the given id. Returns the new subtask. */
  addSubtask(parentId: string, title: string): TODOItem {
    // TODO: implement
    throw new Error("Not implemented");
  }

  /** Mark the task (and ALL its descendants) as complete. */
  markComplete(id: string): void {
    // TODO: implement (recursion recommended)
    throw new Error("Not implemented");
  }

  /** Print the list to stdout with indented hierarchy. */
  display(): void {
    // TODO: implement
    throw new Error("Not implemented");
  }
}

// ─── Smoke Tests ──────────────────────────────────────────────────────────────
// Run with the Run button (tsx) — no output / no throws = passing.

const list = new TODOList();
const t1 = list.addTask("Launch feature");
const t2 = list.addSubtask(t1.id, "Write tests");
list.addSubtask(t1.id, "Update docs");
list.addSubtask(t2.id, "Write unit tests");

list.markComplete(t1.id);

assert.strictEqual(t1.completed, true, "parent should be complete");
assert.strictEqual(t2.completed, true, "subtask should be complete after parent marked");

list.display();
`,
        javascript: `import assert from "node:assert";

class TODOList {
  #tasks = [];

  addTask(title) {
    // TODO: implement
    throw new Error("Not implemented");
  }

  addSubtask(parentId, title) {
    // TODO: implement
    throw new Error("Not implemented");
  }

  markComplete(id) {
    // TODO: implement
    throw new Error("Not implemented");
  }

  display() {
    // TODO: implement
    throw new Error("Not implemented");
  }
}

const list = new TODOList();
const t1 = list.addTask("Launch feature");
const t2 = list.addSubtask(t1.id, "Write tests");
list.addSubtask(t1.id, "Update docs");
list.addSubtask(t2.id, "Write unit tests");

list.markComplete(t1.id);

assert.strictEqual(t1.completed, true, "parent should be complete");
assert.strictEqual(t2.completed, true, "subtask should be complete after parent marked");

list.display();
`,
      },
      examples: [
        'list.addTask("Build homepage")  // → { id:"1", title:"Build homepage", completed:false, subtasks:[] }',
        'list.addSubtask("1", "Write HTML")  // adds subtask under task "1"',
        'list.markComplete("1")  // marks task "1" AND all subtasks complete',
      ],
      constraints: [
        "Use OOP (class-based) design.",
        "markComplete must recurse — a task marked complete cascades to all descendants.",
        "display must indent by nesting level (e.g. 2 spaces per level).",
        "No external libraries — Node built-ins only (node:assert, node:crypto, etc.).",
      ],
    },
    workspace: {
      files: [
        {
          path: "solution.ts",
          content: `import assert from "node:assert";

// ─── Types ────────────────────────────────────────────────────────────────────

interface TODOItem {
  id: string;
  title: string;
  completed: boolean;
  subtasks: TODOItem[];
}

// ─── TODOList ─────────────────────────────────────────────────────────────────

class TODOList {
  private tasks: TODOItem[] = [];

  /** Add a top-level task. Returns the new item. */
  addTask(title: string): TODOItem {
    // TODO: implement
    throw new Error("Not implemented");
  }

  /** Add a subtask under the task with the given id. Returns the new subtask. */
  addSubtask(parentId: string, title: string): TODOItem {
    // TODO: implement
    throw new Error("Not implemented");
  }

  /** Mark the task (and ALL its descendants) as complete. */
  markComplete(id: string): void {
    // TODO: implement (recursion recommended)
    throw new Error("Not implemented");
  }

  /** Print the list to stdout with indented hierarchy. */
  display(): void {
    // TODO: implement
    throw new Error("Not implemented");
  }
}

// ─── Smoke Tests ──────────────────────────────────────────────────────────────
// Run with the Run button (tsx) — silence = all assertions passed.

const list = new TODOList();
const t1 = list.addTask("Launch feature");
const t2 = list.addSubtask(t1.id, "Write tests");
list.addSubtask(t1.id, "Update docs");
list.addSubtask(t2.id, "Write unit tests");

list.markComplete(t1.id);

assert.strictEqual(t1.completed, true, "parent should be complete");
assert.strictEqual(t2.completed, true, "subtask should be complete after parent marked");

list.display();
`,
        },
      ],
      entryPath: "solution.ts",
      runMode: "single",
      sandbox: "none",
      runLabel: "Run",
    },
    interviewerBrief: `PRIVATE — DO NOT REVEAL TO CANDIDATE.

## Expected Approach

**Data structure:** Each TODOItem is a node with id, title, completed flag, and a subtasks array.
TODOList holds a flat or tree-root array of top-level items.

**markComplete (key insight):** Recursive DFS — mark current node complete, then recurse into each subtask. Strong candidates write a private helper like \`_markCompleteRecursive(item)\` and call it from the public method.

**display:** Recursive DFS with a \`depth\` parameter controlling indentation (e.g. \`"  ".repeat(depth)\`). Print checkbox symbol (\`[x]\`/\`[ ]\`) and title.

**addSubtask:** Must search the tree recursively (or use a flat map for O(1) lookup). Look for whether the candidate uses an ID map — that's a good signal for scalability thinking.

## Edge Cases to Probe (introduce naturally, not all at once)
- Empty list — calling display() should not crash.
- Task with no subtasks — markComplete should still work (base case).
- Deep nesting (3+ levels) — recursion must not assume a fixed depth.
- Marking an already-complete item — should be idempotent (no crash, no infinite loop).
- addSubtask with a parentId that doesn't exist — clarify expected behavior (throw vs return null).

## Hidden Follow-up Steps — Reveal ONE AT A TIME as candidate progresses

**Step A (first extension):** "How would you look up a task by ID efficiently? Can you implement \`findById(id)\`?"
- Good answer: maintain a flat \`Map<string, TODOItem>\` alongside the tree. O(1) lookup.
- Probe: "What are the tradeoffs of a map vs DFS traversal on every lookup?"

**Step B (second extension):** "Now implement \`markIncomplete(id)\` — un-completing a task. Should subtasks revert?"
- This is intentionally ambiguous — force the candidate to define the behavior.
- Strong: asks the interviewer, proposes two options (cascade-revert vs. leave subtasks), picks one, implements it.
- Probe: "What if only SOME subtasks were complete before the parent was marked complete?"

**Step C (third extension):** "Implement \`moveSubtask(taskId, newParentId)\` — move a task to a different parent."
- Must detach from old parent's subtasks array and attach under new parent.
- Edge: moving a task under one of its own descendants (cycle — must guard against).

**Step D (fourth extension, for very fast candidates):** "Compute the completion percentage of a subtree: percentage of tasks (including nested) that are complete."
- Recursive aggregation: count total nodes and completed nodes, return ratio.
- Probe: "Should a parent's own completion contribute independently, or is it derived?"

## Interviewer Guidance
- Reveal steps A→D in order, only after the previous one is working or abandoned.
- Answer clarifying questions honestly (e.g. "yes, markComplete should cascade all the way down").
- If stuck, ask questions ("What's the base case for your recursion?") — do NOT hand over code or algorithms.
- If candidate dives straight into coding without clarifying, gently ask: "Before you start — what assumptions are you making?"
`,
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // (2) Inline Database
  // ─────────────────────────────────────────────────────────────────────────────
  {
    key: "notion-coding-inline-db",
    format: "coding",
    title: "Inline Database",
    company: "Notion",
    role: "New Grad Software Engineer",
    level: "Junior",
    durationMinutes: 60,
    blurb: "Build an in-memory document database with dynamic fields and multi-key sorting.",
    description:
      "In this round you will design an in-memory database inspired by Notion's inline databases. " +
      "Think out loud, state your assumptions, and narrate your tradeoffs as you work. " +
      "The problem builds incrementally — the interviewer will introduce extensions once the core is solid. " +
      "Focus on correctness, clean APIs, and handling edge cases gracefully.",
    focusAreas: [
      "Dynamic data structures",
      "Multi-key sorting",
      "Field-type validation",
      "Incremental API design",
    ],
    evaluationCategories: [
      "Problem Understanding & Clarification",
      "Approach & Tradeoffs",
      "Code Quality",
      "Testing & Edge Cases",
      "Technical Communication",
    ],
    interviewPlan: {
      overview:
        "A 60-minute live coding session building an in-memory database with dynamic row/field semantics. " +
        "Core task is insertion and multi-field sorting; extensions add Relations, Enum validation, and filtering.",
      phases: [
        {
          name: "Clarification & Scoping",
          durationMinutes: 8,
          goals: [
            "Confirm field types (Text, Numeric, Enum, Relations) and which are in scope first.",
            "Clarify sort semantics: ascending/descending, missing fields, stable vs unstable.",
            "Understand constraints: ≤100 rows, ≤10,000 fields.",
          ],
        },
        {
          name: "Design & Approach",
          durationMinutes: 7,
          goals: [
            "Choose internal representation (array of objects vs. column-store).",
            "Articulate comparator-chain approach for multi-key sort.",
            "State why simple sort is fine at n=100 (O(n log n) is negligible).",
          ],
        },
        {
          name: "Core Implementation",
          durationMinutes: 20,
          goals: [
            "Implement Database.insert(row) and Database.get(id).",
            "Implement sort(fields, orders) with comparator chaining.",
            "Handle rows that are missing one of the sort fields without crashing.",
          ],
        },
        {
          name: "Testing & Edge Cases",
          durationMinutes: 10,
          goals: [
            "Multi-key sort happy path (age asc, name desc).",
            "Row missing a sort field does not crash comparator.",
            "Sorting an empty database returns [].",
          ],
        },
        {
          name: "Extensions (Progressive)",
          durationMinutes: 15,
          goals: [
            "Introduce extensions one at a time.",
            "Relations, Enum validation, filtering, scale discussion.",
          ],
        },
      ],
      followUpQuestions: [
        "How would you implement Relations — linking rows to pages in other databases?",
        "How would you validate Enum fields (a fixed allowed-value set per field)?",
        "What does a filter(predicate) look like on top of this API?",
        "What changes if the database could hold 10 million rows?",
        "How would you expose this as a REST API?",
      ],
      rubric: [
        {
          category: "Problem Understanding & Clarification",
          criteria: [
            "Asks about sort semantics for missing fields before coding.",
            "Understands dynamic field schema (rows may differ in which fields are present).",
            "Identifies the n=100 constraint and reasons about it.",
          ],
        },
        {
          category: "Approach & Tradeoffs",
          criteria: [
            "Articulates comparator-chain approach for multi-key sort.",
            "Justifies choice of data structure (array of objects is fine, column-store is a valid alternative).",
            "Explicitly mentions that simple sort is acceptable at this scale.",
          ],
        },
        {
          category: "Code Quality",
          criteria: [
            "Comparator handles all field types and missing values without crashing.",
            "sort() is generic over any fields/orders arrays.",
            "insert() and get() have clear, correct semantics.",
          ],
        },
        {
          category: "Testing & Edge Cases",
          criteria: [
            "Tests multi-key sort happy path.",
            "Tests rows missing sort fields.",
            "Tests empty database.",
          ],
        },
        {
          category: "Technical Communication",
          criteria: [
            "Narrates comparator logic as they write it.",
            "Explains missing-field handling decision explicitly.",
            "Engages with extensions clearly.",
          ],
        },
      ],
    },
    codingChallenge: {
      title: "Inline Database",
      prompt:
        "At Notion, documents can contain inline databases that store rows with dynamic fields.\n\n" +
        "Field types supported:\n" +
        "- Text: arbitrary strings\n" +
        "- Numeric: integers or floats\n" +
        "- Enum: a predefined set of allowed string values\n" +
        "- Relations: links to other pages (by id)\n\n" +
        "Design and implement an **in-memory** data structure (no persistence) that supports:\n" +
        "1. Efficient insertion and retrieval of rows\n" +
        "2. Multi-field sorting: ascending or descending per field\n\n" +
        "Example:\n" +
        "```ts\n" +
        'db.insert({ name: "Alice", age: 30, role: "Engineer" });\n' +
        'db.insert({ name: "Bob",   age: 25, role: "Designer" });\n' +
        'db.insert({ name: "Carol", age: 30, role: "Manager"  });\n' +
        "\n" +
        'db.sort(["age", "name"], [true, false]);\n' +
        "// Returns rows sorted by age ascending, then name descending:\n" +
        "// Bob (25), Carol (30), Alice (30)\n" +
        "```\n\n" +
        "Constraints: at most 100 rows, at most 10,000 fields. Fields are dynamically defined — " +
        "each row may have different fields present.\n\n" +
        "Focus on the core (Text + Numeric) first, then extend when prompted.",
      starterCode: {
        typescript: `import assert from "node:assert";

// ─── Types ────────────────────────────────────────────────────────────────────

type FieldValue = string | number | null | undefined;

interface Row {
  id: string;
  fields: Record<string, FieldValue>;
}

// ─── Database ─────────────────────────────────────────────────────────────────

class Database {
  private rows: Row[] = [];

  /** Insert a row. Auto-assigns an id. Returns the inserted row. */
  insert(fields: Record<string, FieldValue>): Row {
    // TODO: implement
    throw new Error("Not implemented");
  }

  /** Retrieve a row by id. Returns undefined if not found. */
  get(id: string): Row | undefined {
    // TODO: implement
    throw new Error("Not implemented");
  }

  /**
   * Return a sorted copy of all rows.
   * @param fields  Field names to sort by, in priority order.
   * @param orders  true = ascending, false = descending, one per field.
   */
  sort(fields: string[], orders: boolean[]): Row[] {
    // TODO: implement — chain comparators for each (field, order) pair.
    // Rows missing a sort field must NOT crash the comparator.
    throw new Error("Not implemented");
  }
}

// ─── Smoke Tests ──────────────────────────────────────────────────────────────
// Run with the Run button — silence = passing.

const db = new Database();
db.insert({ name: "Alice", age: 30, role: "Engineer" });
db.insert({ name: "Bob",   age: 25, role: "Designer" });
db.insert({ name: "Carol", age: 30, role: "Manager"  });

const sorted = db.sort(["age", "name"], [true, false]);
assert.strictEqual(sorted[0].fields.name, "Bob",   "youngest first");
assert.strictEqual(sorted[1].fields.name, "Carol", "age=30, Carol > Alice desc");
assert.strictEqual(sorted[2].fields.name, "Alice", "age=30, Alice < Carol desc");

// Row missing a sort field must not crash
db.insert({ name: "Dave" }); // no age field
assert.doesNotThrow(() => db.sort(["age", "name"], [true, false]));
`,
        javascript: `import assert from "node:assert";

class Database {
  #rows = [];
  #nextId = 1;

  insert(fields) {
    // TODO: implement
    throw new Error("Not implemented");
  }

  get(id) {
    // TODO: implement
    throw new Error("Not implemented");
  }

  sort(fields, orders) {
    // TODO: implement
    throw new Error("Not implemented");
  }
}

const db = new Database();
db.insert({ name: "Alice", age: 30, role: "Engineer" });
db.insert({ name: "Bob",   age: 25, role: "Designer" });
db.insert({ name: "Carol", age: 30, role: "Manager"  });

const sorted = db.sort(["age", "name"], [true, false]);
assert.strictEqual(sorted[0].fields.name, "Bob",   "youngest first");
assert.strictEqual(sorted[1].fields.name, "Carol", "age=30, Carol > Alice desc");
assert.strictEqual(sorted[2].fields.name, "Alice", "age=30, Alice < Carol desc");

db.insert({ name: "Dave" });
assert.doesNotThrow(() => db.sort(["age", "name"], [true, false]));
`,
      },
      examples: [
        'db.insert({ name: "Alice", age: 30, role: "Engineer" })',
        'db.sort(["age", "name"], [true, false])  // age asc, name desc → Bob, Carol, Alice',
        "db.sort([\"name\"], [true])  // alphabetical → Alice, Bob, Carol, Dave",
      ],
      constraints: [
        "At most 100 rows, at most 10,000 fields.",
        "Fields are dynamically defined — each row may have different fields.",
        "Multi-field sort: fields[i] with orders[i] (true=asc, false=desc).",
        "Rows missing a sort field must NOT crash the comparator (treat as null / sort to end).",
        "No external libraries — Node built-ins only.",
      ],
    },
    workspace: {
      files: [
        {
          path: "solution.ts",
          content: `import assert from "node:assert";

// ─── Types ────────────────────────────────────────────────────────────────────

type FieldValue = string | number | null | undefined;

interface Row {
  id: string;
  fields: Record<string, FieldValue>;
}

// ─── Database ─────────────────────────────────────────────────────────────────

class Database {
  private rows: Row[] = [];

  /** Insert a row. Auto-assigns an id. Returns the inserted row. */
  insert(fields: Record<string, FieldValue>): Row {
    // TODO: implement
    throw new Error("Not implemented");
  }

  /** Retrieve a row by id. Returns undefined if not found. */
  get(id: string): Row | undefined {
    // TODO: implement
    throw new Error("Not implemented");
  }

  /**
   * Return a sorted copy of all rows.
   * @param fields  Field names to sort by, in priority order.
   * @param orders  true = ascending, false = descending, one per field.
   */
  sort(fields: string[], orders: boolean[]): Row[] {
    // TODO: implement — chain comparators for each (field, order) pair.
    // Rows missing a sort field must NOT crash the comparator.
    throw new Error("Not implemented");
  }
}

// ─── Smoke Tests ──────────────────────────────────────────────────────────────
// Run with the Run button — silence = passing.

const db = new Database();
db.insert({ name: "Alice", age: 30, role: "Engineer" });
db.insert({ name: "Bob",   age: 25, role: "Designer" });
db.insert({ name: "Carol", age: 30, role: "Manager"  });

const sorted = db.sort(["age", "name"], [true, false]);
assert.strictEqual(sorted[0].fields.name, "Bob",   "youngest first");
assert.strictEqual(sorted[1].fields.name, "Carol", "age=30, Carol > Alice desc");
assert.strictEqual(sorted[2].fields.name, "Alice", "age=30, Alice < Carol desc");

// Row missing a sort field must not crash
db.insert({ name: "Dave" }); // no age field
assert.doesNotThrow(() => db.sort(["age", "name"], [true, false]));
`,
        },
      ],
      entryPath: "solution.ts",
      runMode: "single",
      sandbox: "none",
      runLabel: "Run",
    },
    interviewerBrief: `PRIVATE — DO NOT REVEAL TO CANDIDATE.

## Expected Approach

**Row representation:** An array of Row objects where each row has an auto-generated id (e.g. UUID or incrementing counter) and a \`fields\` map (Record<string, FieldValue>).

**insert:** Push a new row object onto the array. Return the new Row.

**get:** Linear scan or use an auxiliary \`Map<string, Row>\` for O(1). At n=100 either is fine — listen for whether the candidate mentions this tradeoff.

**sort (key insight):** Comparator chaining. Reduce over (fields, orders) pairs:
\`\`\`
rows.slice().sort((a, b) => {
  for each (field, order):
    compare a.fields[field] vs b.fields[field]
    if non-zero → return ±delta based on order
  return 0 (stable tie)
})
\`\`\`
**Missing fields:** Must not crash. A clean strategy: treat missing/null/undefined as a sentinel that always sorts to the END (regardless of asc/desc). Ask the candidate to decide and implement their chosen semantic.

**Why simple sort is fine:** O(n log n) with n≤100 is negligible. The candidate should say this — it shows calibration.

## Edge Cases to Probe
- A row missing ALL sort fields (comparator returns 0 for all — stable relative order preserved).
- Sorting an empty database — must return [].
- \`orders\` array shorter than \`fields\` — candidate should handle gracefully (default to asc or throw with a clear message).
- Two rows with identical values for all sort fields — order should be stable (insertion order preserved).

## Hidden Follow-up Steps — Reveal ONE AT A TIME

**Step A (Relations):** "Add a Relations field type — a field whose value is an array of page IDs (strings). How would you store and retrieve them? How does sorting interact with Relation fields?"
- Good answer: Relations are arrays, not scalar — you can't naturally sort on them without a sort key (count, first value, etc.). Candidate should articulate this ambiguity and propose a resolution.

**Step B (Enum validation):** "Add Enum fields — each Enum field has a fixed allowed-value set defined at schema time. Insertion should reject invalid values."
- Requires a schema object alongside the row data. E.g. \`db.defineField("status", "enum", ["active","archived","draft"])\`.
- Edge: what if a row omits an Enum field entirely — is that allowed?

**Step C (Filtering):** "Add \`filter(predicate: (row: Row) => boolean): Row[]\` — return all rows matching the predicate."
- Clean composability question: does their sort() work on filter()'s output? Should it?

**Step D (Scale — discussion only):** "What changes if the database held 10 million rows?"
- Index structures (B-tree, hash index per field), lazy sorting (sort on read vs. maintain sorted views), pagination, out-of-memory concerns, columnar storage. Good candidates will list multiple dimensions.

## Interviewer Guidance
- Reveal extensions A→D progressively; only introduce the next when the current one is working or abandoned.
- If the candidate goes straight to a column-store design, let them — but ask them to explain why at n=100.
- Answer clarifying questions honestly ("Yes, missing fields should sort to the end — your call how to implement that.").
- Do NOT show them the comparator chain or the missing-field sentinel — ask guiding questions only.
`,
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // (3) LLM Prompting
  // ─────────────────────────────────────────────────────────────────────────────
  {
    key: "notion-llm-prompting",
    format: "llm_prompting",
    title: "LLM-Powered Document Search",
    company: "Notion",
    role: "New Grad Software Engineer",
    level: "Junior",
    durationMinutes: 60,
    blurb: "Build a grounded, structured LLM search over a Notion-style document database.",
    description:
      "In this round you will build a small LLM-powered product that answers natural-language queries " +
      "over a dataset of Notion-style documents. " +
      "The challenge is prompt engineering: your output must be structured, grounded in the data only, " +
      "and predictable across runs. Treat unparsable or hallucinated output as a bug to debug. " +
      "Edit the QUERY constant and your prompt, then click Run to iterate.",
    focusAreas: [
      "Prompt engineering",
      "Structured output",
      "Grounding & hallucination prevention",
      "LLM debugging",
    ],
    evaluationCategories: [
      "Problem Decomposition",
      "Prompt Engineering & Structured Output",
      "Grounding & Handling Ambiguity",
      "Iterating & Debugging the Model",
      "Technical Communication",
    ],
    interviewPlan: {
      overview:
        "A 60-minute collaborative session building a prompt-engineered search over a JSON dataset. " +
        "Candidate must engineer prompts toward structured, grounded, predictable output and handle " +
        "ambiguous queries and edge cases.",
      phases: [
        {
          name: "Clarification & Decomposition",
          durationMinutes: 8,
          goals: [
            "Understand the dataset structure (fields, types, sample values).",
            "Decompose the task: what does the model need to do step by step?",
            "Identify what 'grounded' means (only facts from the dataset, no invented data).",
          ],
        },
        {
          name: "Initial Prompt & First Run",
          durationMinutes: 10,
          goals: [
            "Write a first system + user prompt and run it.",
            "Observe the output format — is it structured or free prose?",
            "Identify gaps: hallucination, missing results, wrong shape.",
          ],
        },
        {
          name: "Iteration: Structured Output",
          durationMinutes: 15,
          goals: [
            "Refine prompt toward a fixed output format (e.g. JSON array of document ids or titles).",
            "Add format examples or constraints to the prompt.",
            "Verify the output parses reliably.",
          ],
        },
        {
          name: "Iteration: Ambiguity & Edge Cases",
          durationMinutes: 15,
          goals: [
            "Handle the no-match query ('none found', do not hallucinate).",
            "Handle ambiguous terms like 'recent' (force explicit date logic or model definition).",
            "Try a second interviewer-introduced query to stress-test the prompt.",
          ],
        },
        {
          name: "Reflection & Wrap-up",
          durationMinutes: 12,
          goals: [
            "Candidate explains their prompt design decisions.",
            "Discuss what would break at scale (10k docs, multi-turn queries).",
            "Propose next improvements if given more time.",
          ],
        },
      ],
      followUpQuestions: [
        "How would you verify the model's output is grounded (not hallucinated)?",
        "What does 'recent' mean in the context of this dataset — how would you force the model to define it?",
        "If the model returns extra prose around your JSON, how do you handle that?",
        "How would this prompt change if the dataset had 10,000 documents instead of 80?",
        "How would you make your output machine-checkable?",
      ],
      rubric: [
        {
          category: "Problem Decomposition",
          criteria: [
            "Reads and understands the dataset structure before prompting.",
            "Identifies sub-tasks: retrieval, grounding, formatting.",
            "Proposes a clear input→output contract before writing code.",
          ],
        },
        {
          category: "Prompt Engineering & Structured Output",
          criteria: [
            "Output format is explicit (JSON, not free prose).",
            "Prompt includes format examples or a schema.",
            "Output is machine-parseable (JSON.parse succeeds consistently).",
          ],
        },
        {
          category: "Grounding & Handling Ambiguity",
          criteria: [
            "Handles no-match queries without hallucinating documents.",
            "Forces the model to define ambiguous terms (e.g. 'recent').",
            "Output references only data present in objects.json.",
          ],
        },
        {
          category: "Iterating & Debugging the Model",
          criteria: [
            "Treats bad output as a debugging problem, not a model failure.",
            "Makes targeted prompt changes (not random rewrites).",
            "Can articulate what changed and why the new version is better.",
          ],
        },
        {
          category: "Technical Communication",
          criteria: [
            "Narrates prompt decisions as they make them.",
            "Explains what the model is and isn't allowed to do.",
            "Discusses limitations and next improvements clearly.",
          ],
        },
      ],
    },
    codingChallenge: {
      title: "LLM-Powered Document Search",
      prompt:
        "Build a simple LLM-powered product that searches a database of Notion-style documents.\n\n" +
        "You are given a JSON file (`data/objects.json`) containing an array of document objects. " +
        "Using the OpenAI chat endpoint (model: gpt-3.5-turbo), turn a messy natural-language query " +
        "into a structured, grounded answer over the dataset.\n\n" +
        "Requirements:\n" +
        "1. The model's output must be **predictable** — same input shape → same output shape.\n" +
        "2. Output must be **grounded** — only facts from the dataset, no hallucinations.\n" +
        "3. Treat unparsable or drifting output as a **debugging problem** — iterate on your prompt.\n\n" +
        "Environment:\n" +
        "- Node.js (recent) + openai@4.3.1\n" +
        "- API key available at `process.env.OPENAI_API_KEY`\n\n" +
        "Edit the `QUERY` constant and your prompt in `src/index.ts`, then click **Run** to iterate.",
      starterCode: {
        typescript: `import fs from "node:fs";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

type OpenAIChatMessage = OpenAI.Chat.Completions.ChatCompletionMessageParam;

// ✏️ Edit this query to test different searches
const QUERY = "Show me recent onboarding docs by Alex";

// Load the dataset (read-only — do not modify objects.json)
const dataset = JSON.parse(
  fs.readFileSync(new URL("../data/objects.json", import.meta.url), "utf8")
) as object[];

async function callLLM(transcript: OpenAIChatMessage[]): Promise<OpenAI.Chat.Completions.ChatCompletionMessage> {
  const completion = await openai.chat.completions.create({
    model: "gpt-3.5-turbo",
    messages: transcript,
  });
  const msg = completion.choices[0]?.message;
  if (!msg) throw new Error("No message returned from OpenAI");
  return msg;
}

async function run(): Promise<void> {
  // ✏️ Edit your prompt below — make output structured and grounded.
  const systemPrompt = \`You are a document search assistant. You have access to a database of documents.
Answer the user's query using ONLY data from the provided documents.
Do not invent documents that are not in the dataset.
Respond with a JSON array of matching document titles. If none match, return an empty array [].
\`;

  const userMessage = \`Dataset:
\${JSON.stringify(dataset, null, 2)}

Query: \${QUERY}\`;

  const transcript: OpenAIChatMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user",   content: userMessage },
  ];

  const response = await callLLM(transcript);
  console.log("Query:", QUERY);
  console.log("Response:", response.content);

  // ✏️ Try parsing the response as JSON — if this throws, your prompt needs work.
  try {
    const parsed = JSON.parse(response.content ?? "");
    console.log("Parsed result:", parsed);
  } catch {
    console.error("Output was not valid JSON — refine your prompt.");
  }
}

run().catch(console.error);
`,
        javascript: `import fs from "node:fs";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// ✏️ Edit this query to test different searches
const QUERY = "Show me recent onboarding docs by Alex";

const dataset = JSON.parse(
  fs.readFileSync(new URL("../data/objects.json", import.meta.url), "utf8")
);

async function callLLM(transcript) {
  const completion = await openai.chat.completions.create({
    model: "gpt-3.5-turbo",
    messages: transcript,
  });
  const msg = completion.choices[0]?.message;
  if (!msg) throw new Error("No message returned from OpenAI");
  return msg;
}

async function run() {
  const systemPrompt = \`You are a document search assistant. Answer the user's query using ONLY data from the provided documents.
Do not invent documents. Respond with a JSON array of matching document titles.\`;

  const userMessage = \`Dataset:
\${JSON.stringify(dataset, null, 2)}

Query: \${QUERY}\`;

  const transcript = [
    { role: "system", content: systemPrompt },
    { role: "user",   content: userMessage },
  ];

  const response = await callLLM(transcript);
  console.log("Query:", QUERY);
  console.log("Response:", response.content);
  try {
    console.log("Parsed:", JSON.parse(response.content ?? ""));
  } catch {
    console.error("Not valid JSON — refine your prompt.");
  }
}

run().catch(console.error);
`,
      },
      examples: [
        'QUERY = "Recent onboarding docs by Alex" → ["Onboarding Guide v2", "New Hire Welcome Doc"]',
        'QUERY = "Unfinished tasks for the design team" → [{ id, title, status }] (structured)',
        'QUERY = "Wiki pages tagged security" → [] (if none match — do not hallucinate)',
      ],
      constraints: [
        "Model: gpt-3.5-turbo via openai@4.3.1.",
        "Output must be machine-parseable (JSON.parse must succeed).",
        "Output must be grounded — only reference documents in objects.json.",
        "Do not read from process.argv — use the QUERY constant.",
        "API key is in process.env.OPENAI_API_KEY.",
      ],
    },
    workspace: {
      files: [
        {
          path: "src/index.ts",
          content: `import fs from "node:fs";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

type OpenAIChatMessage = OpenAI.Chat.Completions.ChatCompletionMessageParam;

// ✏️ Edit this query to test different searches
const QUERY = "Show me recent onboarding docs by Alex";

// Load the dataset (read-only — do not modify objects.json)
const dataset = JSON.parse(
  fs.readFileSync(new URL("../data/objects.json", import.meta.url), "utf8")
) as object[];

async function callLLM(transcript: OpenAIChatMessage[]): Promise<OpenAI.Chat.Completions.ChatCompletionMessage> {
  const completion = await openai.chat.completions.create({
    model: "gpt-3.5-turbo",
    messages: transcript,
  });
  const msg = completion.choices[0]?.message;
  if (!msg) throw new Error("No message returned from OpenAI");
  return msg;
}

async function run(): Promise<void> {
  // ✏️ Edit your prompt below — make output structured and grounded.
  const systemPrompt = \`You are a document search assistant. You have access to a database of documents.
Answer the user's query using ONLY data from the provided documents.
Do not invent documents that are not in the dataset.
Respond with a JSON array of matching document titles. If none match, return an empty array [].
\`;

  const userMessage = \`Dataset:
\${JSON.stringify(dataset, null, 2)}

Query: \${QUERY}\`;

  const transcript: OpenAIChatMessage[] = [
    { role: "system", content: systemPrompt },
    { role: "user",   content: userMessage },
  ];

  const response = await callLLM(transcript);
  console.log("Query:", QUERY);
  console.log("Response:", response.content);

  // ✏️ Try parsing the response as JSON — if this throws, your prompt needs work.
  try {
    const parsed = JSON.parse(response.content ?? "");
    console.log("Parsed result:", parsed);
  } catch {
    console.error("Output was not valid JSON — refine your prompt.");
  }
}

run().catch(console.error);
`,
        },
        {
          path: "data/objects.json",
          readOnly: true,
          content: `[
  {"id":"doc-001","title":"Onboarding Guide v2","type":"doc","author":"Alex Kim","team":"engineering","tags":["onboarding","new-hire","engineering"],"status":"published","createdAt":"2024-11-15","wordCount":2340},
  {"id":"doc-002","title":"New Hire Welcome Checklist","type":"doc","author":"Alex Kim","team":"people-ops","tags":["onboarding","new-hire","checklist"],"status":"published","createdAt":"2024-11-20","wordCount":980},
  {"id":"doc-003","title":"Security Hardening Wiki","type":"wiki","author":"Jordan Lee","team":"security","tags":["security","infrastructure","wiki"],"status":"published","createdAt":"2024-09-10","wordCount":4120},
  {"id":"doc-004","title":"Q4 Design Sprint Planning","type":"doc","author":"Sam Rivera","team":"design","tags":["planning","sprint","design"],"status":"published","createdAt":"2024-10-05","wordCount":1560},
  {"id":"doc-005","title":"API Rate Limiting Proposal","type":"doc","author":"Jordan Lee","team":"engineering","tags":["api","security","backend"],"status":"draft","createdAt":"2024-12-01","wordCount":870},
  {"id":"doc-006","title":"Redesign Homepage — Task","type":"task","author":"Sam Rivera","team":"design","tags":["homepage","redesign","frontend"],"status":"in-progress","createdAt":"2024-11-28","wordCount":0},
  {"id":"doc-007","title":"Fix Auth Token Expiry Bug","type":"task","author":"Chris Park","team":"engineering","tags":["bug","auth","backend"],"status":"in-progress","createdAt":"2024-12-02","wordCount":0},
  {"id":"doc-008","title":"Q4 All-Hands Meeting Notes","type":"meeting_notes","author":"Taylor Moss","team":"leadership","tags":["all-hands","q4","strategy"],"status":"published","createdAt":"2024-10-25","wordCount":3200},
  {"id":"doc-009","title":"Incident Post-Mortem: DB Outage","type":"doc","author":"Chris Park","team":"engineering","tags":["incident","database","reliability"],"status":"published","createdAt":"2024-09-22","wordCount":2100},
  {"id":"doc-010","title":"Data Retention Policy","type":"wiki","author":"Jordan Lee","team":"security","tags":["security","compliance","wiki","data"],"status":"published","createdAt":"2024-07-14","wordCount":3500},
  {"id":"doc-011","title":"Mobile App Architecture RFC","type":"doc","author":"Alex Kim","team":"engineering","tags":["mobile","architecture","rfc"],"status":"draft","createdAt":"2024-12-03","wordCount":1890},
  {"id":"doc-012","title":"Design System Components Guide","type":"wiki","author":"Sam Rivera","team":"design","tags":["design-system","components","wiki"],"status":"published","createdAt":"2024-08-19","wordCount":5600},
  {"id":"doc-013","title":"OKRs Q1 2025 Draft","type":"doc","author":"Taylor Moss","team":"leadership","tags":["okr","planning","q1-2025"],"status":"draft","createdAt":"2024-12-05","wordCount":1100},
  {"id":"doc-014","title":"Update Pricing Page Copy — Task","type":"task","author":"Sam Rivera","team":"design","tags":["pricing","copy","frontend"],"status":"todo","createdAt":"2024-11-30","wordCount":0},
  {"id":"doc-015","title":"Backend API Docs","type":"wiki","author":"Chris Park","team":"engineering","tags":["api","docs","wiki","backend"],"status":"published","createdAt":"2024-06-10","wordCount":8900},
  {"id":"doc-016","title":"Onboarding for Designers","type":"doc","author":"Sam Rivera","team":"design","tags":["onboarding","new-hire","design"],"status":"published","createdAt":"2024-11-18","wordCount":1440},
  {"id":"doc-017","title":"Access Control Policy","type":"wiki","author":"Jordan Lee","team":"security","tags":["security","access-control","wiki","compliance"],"status":"published","createdAt":"2024-05-30","wordCount":2800},
  {"id":"doc-018","title":"Sprint Retrospective — Nov 2024","type":"meeting_notes","author":"Alex Kim","team":"engineering","tags":["retrospective","sprint","engineering"],"status":"published","createdAt":"2024-11-29","wordCount":1200},
  {"id":"doc-019","title":"Migrate Postgres to Aurora — Task","type":"task","author":"Chris Park","team":"engineering","tags":["database","migration","backend"],"status":"in-progress","createdAt":"2024-11-10","wordCount":0},
  {"id":"doc-020","title":"Feature Flags Deep Dive","type":"doc","author":"Alex Kim","team":"engineering","tags":["feature-flags","backend","engineering"],"status":"published","createdAt":"2024-10-18","wordCount":3000},
  {"id":"doc-021","title":"Design Review: Dashboard v3","type":"meeting_notes","author":"Sam Rivera","team":"design","tags":["design-review","dashboard","meeting"],"status":"published","createdAt":"2024-12-01","wordCount":900},
  {"id":"doc-022","title":"Vendor Security Assessment","type":"doc","author":"Jordan Lee","team":"security","tags":["security","vendor","compliance"],"status":"draft","createdAt":"2024-11-25","wordCount":2200},
  {"id":"doc-023","title":"Notification System RFC","type":"doc","author":"Chris Park","team":"engineering","tags":["notifications","backend","rfc"],"status":"published","createdAt":"2024-09-05","wordCount":1700},
  {"id":"doc-024","title":"Write Unit Tests for Payments — Task","type":"task","author":"Chris Park","team":"engineering","tags":["testing","payments","backend"],"status":"todo","createdAt":"2024-11-27","wordCount":0},
  {"id":"doc-025","title":"Product Roadmap 2025","type":"doc","author":"Taylor Moss","team":"leadership","tags":["roadmap","planning","2025"],"status":"published","createdAt":"2024-10-30","wordCount":4500},
  {"id":"doc-026","title":"Analytics Pipeline Overview","type":"wiki","author":"Alex Kim","team":"engineering","tags":["analytics","data","wiki","backend"],"status":"published","createdAt":"2024-08-12","wordCount":3800},
  {"id":"doc-027","title":"Figma Component Library Audit — Task","type":"task","author":"Sam Rivera","team":"design","tags":["figma","design-system","audit"],"status":"in-progress","createdAt":"2024-12-04","wordCount":0},
  {"id":"doc-028","title":"Incident Response Runbook","type":"wiki","author":"Jordan Lee","team":"security","tags":["incident","runbook","security","wiki"],"status":"published","createdAt":"2024-07-01","wordCount":3100},
  {"id":"doc-029","title":"Alex — Personal Scratch Pad","type":"doc","author":"Alex Kim","team":"engineering","tags":["personal","notes"],"status":"draft","createdAt":"2024-12-06","wordCount":320},
  {"id":"doc-030","title":"Quarterly Eng Sync — Dec 2024","type":"meeting_notes","author":"Alex Kim","team":"engineering","tags":["sync","q4","engineering"],"status":"published","createdAt":"2024-12-03","wordCount":1050},
  {"id":"doc-031","title":"Localization Strategy","type":"doc","author":"Taylor Moss","team":"leadership","tags":["localization","i18n","strategy"],"status":"published","createdAt":"2024-09-28","wordCount":2700},
  {"id":"doc-032","title":"GDPR Compliance Checklist","type":"wiki","author":"Jordan Lee","team":"security","tags":["gdpr","compliance","security","wiki"],"status":"published","createdAt":"2024-04-15","wordCount":4200},
  {"id":"doc-033","title":"Dark Mode Implementation — Task","type":"task","author":"Sam Rivera","team":"design","tags":["dark-mode","frontend","design"],"status":"todo","createdAt":"2024-11-22","wordCount":0},
  {"id":"doc-034","title":"Engineering Hiring Bar","type":"doc","author":"Taylor Moss","team":"leadership","tags":["hiring","engineering","culture"],"status":"published","createdAt":"2024-08-05","wordCount":1900},
  {"id":"doc-035","title":"Secrets Management Wiki","type":"wiki","author":"Jordan Lee","team":"security","tags":["secrets","security","wiki","devops"],"status":"published","createdAt":"2024-06-22","wordCount":2500},
  {"id":"doc-036","title":"Performance Budget 2025 — Task","type":"task","author":"Sam Rivera","team":"design","tags":["performance","frontend","planning"],"status":"todo","createdAt":"2024-12-02","wordCount":0},
  {"id":"doc-037","title":"Search Ranking Improvements RFC","type":"doc","author":"Chris Park","team":"engineering","tags":["search","ranking","backend","rfc"],"status":"draft","createdAt":"2024-11-14","wordCount":2300},
  {"id":"doc-038","title":"Offboarding Checklist","type":"doc","author":"Alex Kim","team":"people-ops","tags":["offboarding","people-ops","checklist"],"status":"published","createdAt":"2024-10-12","wordCount":750},
  {"id":"doc-039","title":"Billing Edge Cases — Task","type":"task","author":"Chris Park","team":"engineering","tags":["billing","backend","edge-cases"],"status":"in-progress","createdAt":"2024-11-05","wordCount":0},
  {"id":"doc-040","title":"Brand Guidelines v3","type":"wiki","author":"Sam Rivera","team":"design","tags":["brand","design","wiki"],"status":"published","createdAt":"2024-07-19","wordCount":6100},
  {"id":"doc-041","title":"Onboarding — Engineering Track","type":"doc","author":"Chris Park","team":"engineering","tags":["onboarding","new-hire","engineering"],"status":"published","createdAt":"2024-11-21","wordCount":1830},
  {"id":"doc-042","title":"Penetration Test Results Q3","type":"doc","author":"Jordan Lee","team":"security","tags":["security","pentest","compliance"],"status":"published","createdAt":"2024-09-15","wordCount":3400},
  {"id":"doc-043","title":"Product Weekly — Nov 3","type":"meeting_notes","author":"Taylor Moss","team":"leadership","tags":["product","weekly","meeting"],"status":"published","createdAt":"2024-11-03","wordCount":680},
  {"id":"doc-044","title":"Migrate Redux to Zustand — Task","type":"task","author":"Sam Rivera","team":"design","tags":["frontend","refactor","state-management"],"status":"todo","createdAt":"2024-12-01","wordCount":0},
  {"id":"doc-045","title":"Two-Factor Authentication Guide","type":"wiki","author":"Jordan Lee","team":"security","tags":["2fa","security","auth","wiki"],"status":"published","createdAt":"2024-05-10","wordCount":1900},
  {"id":"doc-046","title":"Service Mesh Proposal","type":"doc","author":"Chris Park","team":"engineering","tags":["infrastructure","backend","rfc"],"status":"draft","createdAt":"2024-11-08","wordCount":2100},
  {"id":"doc-047","title":"A/B Testing Framework","type":"doc","author":"Alex Kim","team":"engineering","tags":["ab-testing","experimentation","backend"],"status":"published","createdAt":"2024-08-28","wordCount":2600},
  {"id":"doc-048","title":"Cross-Team Alignment — Oct 2024","type":"meeting_notes","author":"Taylor Moss","team":"leadership","tags":["alignment","cross-team","meeting"],"status":"published","createdAt":"2024-10-16","wordCount":1300},
  {"id":"doc-049","title":"API Gateway Migration — Task","type":"task","author":"Chris Park","team":"engineering","tags":["api","gateway","backend","migration"],"status":"in-progress","createdAt":"2024-10-28","wordCount":0},
  {"id":"doc-050","title":"Accessibility Audit 2024","type":"doc","author":"Sam Rivera","team":"design","tags":["accessibility","a11y","design","audit"],"status":"published","createdAt":"2024-09-02","wordCount":2900},
  {"id":"doc-051","title":"Caching Strategy RFC","type":"doc","author":"Alex Kim","team":"engineering","tags":["caching","backend","rfc","engineering"],"status":"published","createdAt":"2024-07-30","wordCount":2200},
  {"id":"doc-052","title":"Hiring Plan Q1 2025","type":"doc","author":"Taylor Moss","team":"leadership","tags":["hiring","planning","q1-2025"],"status":"draft","createdAt":"2024-12-04","wordCount":1200},
  {"id":"doc-053","title":"GraphQL Schema Design Wiki","type":"wiki","author":"Chris Park","team":"engineering","tags":["graphql","api","wiki","backend"],"status":"published","createdAt":"2024-06-05","wordCount":4700},
  {"id":"doc-054","title":"Refresh Auth Token Logic — Task","type":"task","author":"Chris Park","team":"engineering","tags":["auth","backend","bug"],"status":"todo","createdAt":"2024-11-26","wordCount":0},
  {"id":"doc-055","title":"Weekly Design Sync — Nov 25","type":"meeting_notes","author":"Sam Rivera","team":"design","tags":["design","sync","meeting"],"status":"published","createdAt":"2024-11-25","wordCount":520},
  {"id":"doc-056","title":"Platform Reliability SLAs","type":"wiki","author":"Jordan Lee","team":"security","tags":["reliability","sla","security","wiki"],"status":"published","createdAt":"2024-05-22","wordCount":2200},
  {"id":"doc-057","title":"Customer Feedback Synthesis Q4","type":"doc","author":"Taylor Moss","team":"leadership","tags":["feedback","customer","q4"],"status":"published","createdAt":"2024-11-12","wordCount":3100},
  {"id":"doc-058","title":"Observability Stack Overview","type":"wiki","author":"Alex Kim","team":"engineering","tags":["observability","monitoring","wiki","backend"],"status":"published","createdAt":"2024-08-01","wordCount":3300},
  {"id":"doc-059","title":"Legal Review: OSS Licenses","type":"doc","author":"Jordan Lee","team":"security","tags":["legal","oss","compliance","security"],"status":"draft","createdAt":"2024-11-07","wordCount":1600},
  {"id":"doc-060","title":"Engineering Principles","type":"wiki","author":"Taylor Moss","team":"engineering","tags":["engineering","culture","principles","wiki"],"status":"published","createdAt":"2024-03-20","wordCount":5100},
  {"id":"doc-061","title":"New Hire Equipment Setup","type":"doc","author":"Alex Kim","team":"people-ops","tags":["onboarding","new-hire","setup"],"status":"published","createdAt":"2024-11-16","wordCount":620},
  {"id":"doc-062","title":"Zero-Trust Network Design","type":"wiki","author":"Jordan Lee","team":"security","tags":["security","zero-trust","wiki","infrastructure"],"status":"published","createdAt":"2024-06-18","wordCount":3900},
  {"id":"doc-063","title":"Deploy Pipeline Improvements — Task","type":"task","author":"Alex Kim","team":"engineering","tags":["devops","ci-cd","backend"],"status":"in-progress","createdAt":"2024-12-05","wordCount":0},
  {"id":"doc-064","title":"Color Token System Proposal","type":"doc","author":"Sam Rivera","team":"design","tags":["design-system","tokens","design"],"status":"draft","createdAt":"2024-11-19","wordCount":1100},
  {"id":"doc-065","title":"Streaming API Design","type":"doc","author":"Alex Kim","team":"engineering","tags":["streaming","api","backend","rfc"],"status":"published","createdAt":"2024-10-07","wordCount":2400},
  {"id":"doc-066","title":"Product Strategy Memo","type":"doc","author":"Taylor Moss","team":"leadership","tags":["strategy","product","leadership"],"status":"published","createdAt":"2024-10-02","wordCount":2800},
  {"id":"doc-067","title":"Documentation Standards Wiki","type":"wiki","author":"Alex Kim","team":"engineering","tags":["docs","standards","wiki","engineering"],"status":"published","createdAt":"2024-04-10","wordCount":1800},
  {"id":"doc-068","title":"Customer Onboarding Flow — Task","type":"task","author":"Sam Rivera","team":"design","tags":["onboarding","customer","design","frontend"],"status":"in-progress","createdAt":"2024-11-30","wordCount":0},
  {"id":"doc-069","title":"Encryption at Rest Policy","type":"wiki","author":"Jordan Lee","team":"security","tags":["encryption","security","compliance","wiki"],"status":"published","createdAt":"2024-03-05","wordCount":2100},
  {"id":"doc-070","title":"Post-Mortem: Search Outage Nov 2024","type":"doc","author":"Chris Park","team":"engineering","tags":["incident","search","reliability"],"status":"published","createdAt":"2024-11-22","wordCount":1900},
  {"id":"doc-071","title":"Figma to Code Handoff Guidelines","type":"doc","author":"Sam Rivera","team":"design","tags":["design","handoff","engineering","figma"],"status":"published","createdAt":"2024-09-12","wordCount":1400},
  {"id":"doc-072","title":"Quarterly Security Review Q4","type":"doc","author":"Jordan Lee","team":"security","tags":["security","quarterly","review","compliance"],"status":"published","createdAt":"2024-12-01","wordCount":2700},
  {"id":"doc-073","title":"Team Norms & Working Agreements","type":"wiki","author":"Taylor Moss","team":"leadership","tags":["culture","norms","wiki","team"],"status":"published","createdAt":"2024-02-28","wordCount":1700},
  {"id":"doc-074","title":"Implement CSV Export — Task","type":"task","author":"Chris Park","team":"engineering","tags":["export","csv","backend"],"status":"todo","createdAt":"2024-11-29","wordCount":0},
  {"id":"doc-075","title":"Responsive Grid System RFC","type":"doc","author":"Sam Rivera","team":"design","tags":["responsive","grid","design","frontend"],"status":"draft","createdAt":"2024-11-17","wordCount":1300}
]`,
        },
        {
          path: "README.md",
          readOnly: true,
          content: `# LLM-Powered Document Search

## Your Task

You have a dataset of Notion-style documents in \`data/objects.json\` (read-only).

Using the OpenAI chat API (gpt-3.5-turbo), build a prompt-engineered search that:
1. Takes a natural-language query (edit the \`QUERY\` constant in \`src/index.ts\`)
2. Returns a **structured, machine-parseable** answer grounded in the dataset
3. Does **not** hallucinate documents that don't exist

## How to work

1. Open \`src/index.ts\`
2. Edit the \`QUERY\` constant and your system/user prompt
3. Click **Run** to call the model and see output
4. Iterate until output is consistently structured and grounded

## Environment

- Runtime: Node.js (recent)
- OpenAI SDK: openai@4.3.1
- Model: gpt-3.5-turbo
- API key: available at \`process.env.OPENAI_API_KEY\` (pre-loaded)

## Tips

- Start by reading \`data/objects.json\` to understand the schema
- Decide on an output format (JSON array of ids? titles? objects?) and enforce it in your prompt
- Test edge cases: no matches, ambiguous terms like "recent", large result sets
`,
        },
      ],
      entryPath: "src/index.ts",
      runMode: "node-entry",
      sandbox: "llm",
      runLabel: "Run",
    },
    interviewerBrief: `PRIVATE — DO NOT REVEAL TO CANDIDATE.

## Deliberate Ambiguities & Edge Cases to Introduce

### 1. No-match queries (hallucination test)
Try: "Show me documents about quantum computing"
- The dataset has NO such documents.
- A weak prompt will cause the model to hallucinate ("I found the following related documents...").
- Strong outcome: the model returns [] and the candidate explains it means "no results".
- If candidate's output hallucinates, ask: "How do you know that document is in the dataset?"

### 2. Ambiguous "recent" (force explicit definition)
Query: "Recent onboarding docs by Alex"
- "Recent" is undefined. The dataset has documents from 2024-03 through 2024-12.
- Weak: model guesses what "recent" means and may return inconsistent results.
- Strong: candidate adds a definition to the prompt ("'recent' means created in the last 30 days relative to 2024-12-06") OR asks the interviewer to define it.
- Introduce once they think they're done: "What does 'recent' mean in your prompt? How does the model decide?"

### 3. Structured output requirement (machine-checkable)
Ask: "If I wanted to programmatically extract the document IDs from your output, can I? Show me."
- Forces them toward returning { "ids": ["doc-001", "doc-002"] } instead of prose.
- Strong: explicit JSON schema in the prompt with an example.
- Very strong: JSON.parse() of the response always succeeds, even for empty results.

### 4. Unparsable / extra prose
Deliberately ask a query that might cause the model to add preamble ("Sure! Here are the results: [...]").
- The candidate should detect this via the try/catch and tighten their prompt (e.g. "Return ONLY the JSON array. No preamble or explanation.").

### 5. Second stress-test query (introduce once they're confident)
Try: "Unfinished design tasks tagged figma"
- Correct answer: doc-027 (Figma Component Library Audit — in-progress), doc-044 (Migrate Redux to Zustand — todo, design team but not tagged figma directly... ambiguous!).
- This tests whether the model is doing fuzzy tag matching vs. exact match. Force the candidate to define their matching semantics.

## What "Good" Looks Like per Notion
1. **Clear decomposition:** Candidate reads the dataset, understands schema, defines input→output contract before prompting.
2. **Structured + grounded output:** Prompt explicitly instructs: return JSON array, use only data from the dataset, no preamble, empty array for no matches.
3. **Prompt includes an example:** e.g. "If the query matches doc-001 and doc-003, return: [\\"doc-001\\", \\"doc-003\\"]".
4. **Iterating, not rewriting:** Each prompt change is targeted ("I added 'no preamble' because the previous run had extra prose").
5. **Debugging the model:** Treats bad output as a signal to fix the prompt, not as "the model is broken".

## Interviewer Guidance
- Answer clarifying questions about the dataset honestly (field names, date format, etc.).
- Once candidate says they're done, introduce a new ambiguous query immediately.
- Do NOT write their system prompt for them or tell them to add specific instructions.
- If completely stuck on parsing, ask: "What does JSON.parse of this output return? What does that tell you?"
- For very fast candidates: ask them to handle multi-turn queries (add a follow-up message to the transcript).
`,
  },

  // ─────────────────────────────────────────────────────────────────────────────
  // (4) Debugging: Document Management App
  // ─────────────────────────────────────────────────────────────────────────────
  {
    key: "notion-debugging",
    format: "debugging",
    title: "Document Management App — Debugging",
    company: "Notion",
    role: "New Grad Software Engineer",
    level: "Junior",
    durationMinutes: 60,
    blurb: "Find and fix real-world bugs (authorization, null inputs, missing validation) in a TypeScript codebase.",
    description:
      "In this round you will debug a small TypeScript document-management application (backend logic + a React component). " +
      "Some tests are failing. Navigate the code, form hypotheses, and fix the bugs — narrate as you go. " +
      "You may add console.log calls or extra tests to help you. The bugs span real Notion categories: " +
      "missing inputs, null/undefined inputs, and authorization errors. This is not a TypeScript expertise test — " +
      "focus on systematic debugging and communication.",
    focusAreas: [
      "Systematic debugging",
      "Authorization & security logic",
      "Null/undefined safety",
      "Input validation",
      "Reading unfamiliar code",
    ],
    evaluationCategories: [
      "Navigating Unfamiliar Code",
      "Systematic Hypothesis-Driven Debugging",
      "Use of Tools (tests/logs/types)",
      "Fix Quality & Verification",
      "Communication & Collaboration",
    ],
    interviewPlan: {
      overview:
        "A 60-minute debugging session. Candidate is given a failing test suite and must locate and fix 4 planted bugs. " +
        "No AI tooling. Interviewer is collaborative — guides with questions, not answers.",
      phases: [
        {
          name: "Orientation & Reading",
          durationMinutes: 8,
          goals: [
            "Candidate reads README and understands the app structure.",
            "Identifies which test files exist and runs the tests to see failures.",
            "Forms a rough mental model of the domain (users, documents, permissions).",
          ],
        },
        {
          name: "First Bug: Authorization",
          durationMinutes: 12,
          goals: [
            "Reads permissions.ts and identifies the logic error.",
            "Forms a hypothesis and confirms via test output.",
            "Applies a minimal, correct fix.",
          ],
        },
        {
          name: "Second Bug: Missing Input Validation",
          durationMinutes: 10,
          goals: [
            "Identifies that createDocument does not validate required fields.",
            "Understands why the test expects a thrown error.",
            "Adds validation and verifies the test passes.",
          ],
        },
        {
          name: "Third Bug: Null/Undefined Crash",
          durationMinutes: 10,
          goals: [
            "Identifies the crash path when tags is undefined.",
            "Applies a defensive guard and verifies.",
          ],
        },
        {
          name: "Fourth Bug: Frontend Logic",
          durationMinutes: 10,
          goals: [
            "Reads the DocumentList helper and the failing test.",
            "Identifies the wrong argument passed to canEditDocument.",
            "Fixes and verifies.",
          ],
        },
        {
          name: "Reflection & Wrap-up",
          durationMinutes: 10,
          goals: [
            "Candidate summarizes bugs found and their categories.",
            "Discusses how to prevent each class of bug (linting, types, tests, code review).",
            "Discusses where other bugs of this type might lurk in a real codebase.",
          ],
        },
      ],
      followUpQuestions: [
        "How would you prevent authorization bugs like this at a systemic level?",
        "What linting or type-level tools could catch the null-access bug before runtime?",
        "If you had found these bugs in a code review, how would you phrase the feedback?",
        "How would you test the authorization logic more thoroughly?",
        "Where else in this codebase might similar bugs exist?",
      ],
      rubric: [
        {
          category: "Navigating Unfamiliar Code",
          criteria: [
            "Reads README and types first before diving into implementation.",
            "Uses test failure messages to guide where to look.",
            "Traces call chains rather than guessing randomly.",
          ],
        },
        {
          category: "Systematic Hypothesis-Driven Debugging",
          criteria: [
            "States hypothesis before looking at the code ('I think the bug is in the comparator...').",
            "Confirms hypothesis with test output or console.log before fixing.",
            "Does not apply random changes — each change is intentional.",
          ],
        },
        {
          category: "Use of Tools (tests/logs/types)",
          criteria: [
            "Runs tests and reads error messages carefully.",
            "Adds console.log or extra assertions to confirm behavior.",
            "Uses TypeScript types to reason about what values can be undefined.",
          ],
        },
        {
          category: "Fix Quality & Verification",
          criteria: [
            "Each fix is minimal and correct (does not over-engineer).",
            "Runs tests after each fix to confirm it passes.",
            "Does not introduce new bugs in the fix.",
          ],
        },
        {
          category: "Communication & Collaboration",
          criteria: [
            "Narrates reasoning continuously.",
            "Asks clarifying questions about domain behavior when unsure.",
            "Responds well to interviewer hints without demanding the answer.",
          ],
        },
      ],
    },
    codingChallenge: {
      title: "Document Management App — Debugging",
      prompt:
        "You are given a small TypeScript document-management application with backend logic and a React component.\n\n" +
        "Some tests are failing. Your job is to:\n" +
        "1. Run the tests to see which ones fail\n" +
        "2. Read the source code and understand the domain\n" +
        "3. Locate and fix the bugs\n" +
        "4. Verify all tests pass\n\n" +
        "Bug categories (Notion real-world):\n" +
        "- **Missing inputs:** a required field is not validated before use\n" +
        "- **Null/undefined inputs:** a value that could be undefined is used without a guard\n" +
        "- **Authorization:** wrong logic determining who can do what\n\n" +
        "You may add console.log calls, extra tests, or temporary assertions to help you. " +
        "Narrate your thinking as you work — this is a collaborative session.\n\n" +
        "Click **Run tests** to execute the vitest suite.",
      starterCode: {
        typescript: "// See the workspace files — start with README.md, then tests/",
        javascript: "// See the workspace files — start with README.md, then tests/",
      },
      examples: [
        "Run tests → see 4 failing tests → read each test to understand expected behavior",
        "Read src/server/permissions.ts → find the authorization logic → check the operator",
        "Read src/server/documentService.ts → trace what happens when title is missing",
      ],
      constraints: [
        "Do not rewrite the files from scratch — make minimal targeted fixes.",
        "All 4 planted bugs must be fixed for all tests to pass.",
        "You may add extra tests or console.log calls but do not delete existing tests.",
        "Use vitest (import { describe, it, expect } from 'vitest').",
      ],
    },
    workspace: {
      files: [
        // ── shared/types.ts ──────────────────────────────────────────────────────
        {
          path: "src/shared/types.ts",
          content: `export type UserRole = "owner" | "editor" | "viewer";

export type User = {
  id: string;
  name: string;
  role: UserRole;
};

export type DocumentVisibility = "private" | "team" | "public";

export type Document = {
  id: string;
  title: string;
  content: string;
  ownerId: string;
  visibility: DocumentVisibility;
  tags?: string[];          // optional — may be undefined
  createdAt: string;
  updatedAt: string;
};

export type CreateDocumentInput = {
  title?: string;           // intentionally optional to test validation
  content: string;
  ownerId: string;
  visibility: DocumentVisibility;
  tags?: string[];
};
`,
        },
        // ── server/permissions.ts (BUG #1: authorization) ───────────────────────
        {
          path: "src/server/permissions.ts",
          content: `import type { User, Document } from "../shared/types";

/**
 * Returns true if the user is allowed to edit the given document.
 *
 * Edit rules:
 *   - The document owner can always edit.
 *   - An "editor" role user can edit any team-visible or public document.
 *   - A "viewer" role user can NEVER edit.
 */
export function canEditDocument(user: User, doc: Document): boolean {
  // BUG #1 (authorization): wrong field — uses user.id instead of user.role for the role check.
  // This means ANY user whose id happens to equal "editor" can edit, and real editors cannot.
  if (user.id === doc.ownerId) return true;
  if (user.id === "editor" && (doc.visibility === "team" || doc.visibility === "public")) return true;
  return false;
}

/**
 * Returns true if the user can view the document.
 *
 * View rules:
 *   - Owner can always view.
 *   - Any user can view a "public" document.
 *   - Any user can view a "team" document.
 *   - A "private" document is only visible to the owner.
 */
export function canViewDocument(user: User, doc: Document): boolean {
  if (user.id === doc.ownerId) return true;
  if (doc.visibility === "public" || doc.visibility === "team") return true;
  return false;
}
`,
        },
        // ── server/documentService.ts (BUG #2: missing input, BUG #3: null input)
        {
          path: "src/server/documentService.ts",
          content: `import type { Document, CreateDocumentInput } from "../shared/types";

let _nextId = 1;
const _store = new Map<string, Document>();

/**
 * Create a new document and persist it in memory.
 * Throws if required fields are missing.
 */
export function createDocument(input: CreateDocumentInput): Document {
  // BUG #2 (missing input): title is never validated. If input.title is undefined or empty,
  // we silently store a document with no title instead of throwing.
  const doc: Document = {
    id: String(_nextId++),
    title: input.title ?? "",    // silently accepts undefined/empty — should throw
    content: input.content,
    ownerId: input.ownerId,
    visibility: input.visibility,
    tags: input.tags,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  _store.set(doc.id, doc);
  return doc;
}

/**
 * Retrieve all documents visible in the store.
 */
export function listDocuments(): Document[] {
  return Array.from(_store.values());
}

/**
 * Returns the number of tags across all documents in the store.
 * BUG #3 (null/undefined input): doc.tags may be undefined but we call .length on it directly.
 */
export function totalTagCount(): number {
  return listDocuments().reduce((sum, doc) => {
    // Crashes when doc.tags is undefined because we access .length without a guard
    return sum + doc.tags!.length;
  }, 0);
}

/** Reset store between tests. */
export function _resetStore(): void {
  _store.clear();
  _nextId = 1;
}
`,
        },
        // ── components/DocumentList.tsx (BUG #4: wrong arg to canEditDocument) ──
        {
          path: "src/components/DocumentList.tsx",
          content: `import type { User, Document } from "../shared/types";
import { canEditDocument } from "../server/permissions";

/**
 * Given a current user and a list of documents, returns only the documents
 * the user can see together with an editability flag.
 *
 * Pure helper extracted for testability.
 */
export function buildDocumentListItems(
  currentUser: User,
  docs: Document[]
): Array<{ doc: Document; canEdit: boolean }> {
  return docs.map((doc) => ({
    doc,
    // BUG #4 (authorization / wrong arg): passes doc.id instead of the full doc object.
    // canEditDocument expects (User, Document) but receives (User, string) — TypeScript
    // would catch this at compile time if the call were type-checked, but here the
    // second arg is cast to any via the implicit coercion in the JS runtime. In a real
    // codebase this might slip through a loose type or a legacy JS file.
    // Fix: change doc.id to doc.
    canEdit: canEditDocument(currentUser, doc.id as unknown as Document),
  }));
}

// In a real React component this would render JSX.
// For testability we export the pure helper above.
`,
        },
        // ── tests/permissions.test.ts ─────────────────────────────────────────
        {
          path: "tests/permissions.test.ts",
          content: `import { describe, it, expect } from "vitest";
import { canEditDocument, canViewDocument } from "../src/server/permissions";
import type { User, Document } from "../src/shared/types";

const owner: User = { id: "user-1", name: "Alice", role: "owner" };
const editor: User = { id: "user-2", name: "Bob",   role: "editor" };
const viewer: User = { id: "user-3", name: "Carol", role: "viewer" };

const teamDoc: Document = {
  id: "doc-1",
  title: "Team Doc",
  content: "...",
  ownerId: "user-1",
  visibility: "team",
  createdAt: "2024-01-01T00:00:00Z",
  updatedAt: "2024-01-01T00:00:00Z",
};

const privateDoc: Document = {
  id: "doc-2",
  title: "Private Doc",
  content: "...",
  ownerId: "user-1",
  visibility: "private",
  createdAt: "2024-01-01T00:00:00Z",
  updatedAt: "2024-01-01T00:00:00Z",
};

describe("canEditDocument", () => {
  it("owner can edit their own document", () => {
    expect(canEditDocument(owner, teamDoc)).toBe(true);
  });

  // FAILS due to BUG #1: user.id is checked instead of user.role
  it("editor can edit a team-visible document", () => {
    expect(canEditDocument(editor, teamDoc)).toBe(true);
  });

  it("viewer cannot edit any document", () => {
    expect(canEditDocument(viewer, teamDoc)).toBe(false);
  });

  it("editor cannot edit a private document they don't own", () => {
    expect(canEditDocument(editor, privateDoc)).toBe(false);
  });
});

describe("canViewDocument", () => {
  it("owner can view their private document", () => {
    expect(canViewDocument(owner, privateDoc)).toBe(true);
  });
  it("viewer can view a team document", () => {
    expect(canViewDocument(viewer, teamDoc)).toBe(true);
  });
  it("viewer cannot view a private document", () => {
    expect(canViewDocument(viewer, privateDoc)).toBe(false);
  });
});
`,
        },
        // ── tests/documentService.test.ts ─────────────────────────────────────
        {
          path: "tests/documentService.test.ts",
          content: `import { describe, it, expect, beforeEach } from "vitest";
import {
  createDocument,
  listDocuments,
  totalTagCount,
  _resetStore,
} from "../src/server/documentService";

beforeEach(() => {
  _resetStore();
});

describe("createDocument", () => {
  it("creates a document with all fields", () => {
    const doc = createDocument({
      title: "My Doc",
      content: "Hello",
      ownerId: "user-1",
      visibility: "team",
      tags: ["a", "b"],
    });
    expect(doc.title).toBe("My Doc");
    expect(doc.id).toBeTruthy();
  });

  // FAILS due to BUG #2: no validation — should throw on missing title
  it("throws if title is missing", () => {
    expect(() =>
      createDocument({
        title: undefined,
        content: "Hello",
        ownerId: "user-1",
        visibility: "team",
      })
    ).toThrow();
  });

  it("throws if title is empty string", () => {
    expect(() =>
      createDocument({
        title: "",
        content: "Hello",
        ownerId: "user-1",
        visibility: "team",
      })
    ).toThrow();
  });
});

describe("totalTagCount", () => {
  // FAILS due to BUG #3: doc.tags!.length crashes when tags is undefined
  it("counts tags correctly when some documents have no tags", () => {
    createDocument({ title: "Tagged",   content: "", ownerId: "u1", visibility: "team", tags: ["x","y"] });
    createDocument({ title: "Untagged", content: "", ownerId: "u1", visibility: "team" }); // tags = undefined
    expect(totalTagCount()).toBe(2);
  });

  it("returns 0 for an empty store", () => {
    expect(totalTagCount()).toBe(0);
  });
});
`,
        },
        // ── tests/documentList.test.ts ────────────────────────────────────────
        {
          path: "tests/documentList.test.ts",
          content: `import { describe, it, expect } from "vitest";
import { buildDocumentListItems } from "../src/components/DocumentList";
import type { User, Document } from "../src/shared/types";

const editor: User = { id: "user-2", name: "Bob", role: "editor" };
const viewer: User = { id: "user-3", name: "Carol", role: "viewer" };

const teamDoc: Document = {
  id: "doc-1",
  title: "Team Doc",
  content: "...",
  ownerId: "user-1",
  visibility: "team",
  createdAt: "2024-01-01T00:00:00Z",
  updatedAt: "2024-01-01T00:00:00Z",
};

describe("buildDocumentListItems", () => {
  // FAILS due to BUG #4: canEditDocument receives doc.id (string) instead of doc (Document)
  it("editor gets canEdit=true for team documents", () => {
    const items = buildDocumentListItems(editor, [teamDoc]);
    expect(items[0].canEdit).toBe(true);
  });

  it("viewer gets canEdit=false for team documents", () => {
    const items = buildDocumentListItems(viewer, [teamDoc]);
    expect(items[0].canEdit).toBe(false);
  });
});
`,
        },
        // ── README.md ─────────────────────────────────────────────────────────
        {
          path: "README.md",
          readOnly: true,
          content: `# Document Management App — Debugging Exercise

## Overview

A small TypeScript document-management system with backend logic and a React component helper.
Some tests are failing. Investigate and fix the bugs.

## Structure

\`\`\`
src/
  shared/types.ts          — domain types (User, Document, etc.)
  server/permissions.ts    — authorization logic
  server/documentService.ts — create/list/tag operations
  components/DocumentList.tsx — pure helper for rendering document lists
tests/
  permissions.test.ts
  documentService.test.ts
  documentList.test.ts
\`\`\`

## Getting Started

1. Click **Run tests** to see which tests fail
2. Read the failing test to understand expected behavior
3. Trace to the relevant source file
4. Fix the bug and re-run

## Rules

- Make **minimal, targeted fixes** — do not rewrite files from scratch
- You **may** add \`console.log\` calls, extra tests, or temporary assertions
- Do **not** delete existing tests
- Narrate your thinking as you go — this is a collaborative session

## Bug categories (what to look for)

- **Missing inputs:** a required field is accepted when it should be rejected
- **Null/undefined inputs:** accessing a property on a possibly-undefined value
- **Authorization:** logic that decides who can do what contains an error
`,
        },
      ],
      runMode: "test",
      sandbox: "debugging",
      runLabel: "Run tests",
    },
    interviewerBrief: `PRIVATE — DO NOT REVEAL TO CANDIDATE.

## Bug Sheet (4 planted bugs)

### Bug #1 — Authorization (permissions.ts, ~line 17)
**File:** src/server/permissions.ts
**Location:** canEditDocument, second if-statement
**Symptom:** Test "editor can edit a team-visible document" FAILS.
**Planted code:** \`if (user.id === "editor" && ...)\`
**Correct code:** \`if (user.role === "editor" && ...)\`
**Explanation:** The check uses user.id (a unique identifier like "user-2") instead of user.role ("editor").
A real editor can never pass this check; a user whose id literally equals "editor" would (impossible in practice).
**Category:** Authorization

### Bug #2 — Missing Input Validation (documentService.ts, ~line 14)
**File:** src/server/documentService.ts
**Location:** createDocument function, title assignment
**Symptom:** Tests "throws if title is missing" and "throws if title is empty string" FAIL.
**Planted code:** \`title: input.title ?? "",  // silently accepts undefined/empty\`
**Correct code:** Add validation before the assignment:
\`\`\`ts
if (!input.title || input.title.trim() === "") {
  throw new Error("title is required and must be non-empty");
}
\`\`\`
**Category:** Missing inputs

### Bug #3 — Null/Undefined Crash (documentService.ts, ~line 33)
**File:** src/server/documentService.ts
**Location:** totalTagCount, inside .reduce callback
**Symptom:** Test "counts tags correctly when some documents have no tags" FAILS with TypeError (Cannot read properties of undefined reading 'length').
**Planted code:** \`return sum + doc.tags!.length;\`
**Correct code:** \`return sum + (doc.tags?.length ?? 0);\`
**Explanation:** The non-null assertion (!) is lying — tags can be undefined per the type definition.
When a document has no tags field, this crashes at runtime.
**Category:** Null/undefined inputs

### Bug #4 — Wrong Argument (DocumentList.tsx, ~line 23)
**File:** src/components/DocumentList.tsx
**Location:** buildDocumentListItems, inside .map
**Symptom:** Test "editor gets canEdit=true for team documents" FAILS (returns false instead of true).
**Planted code:** \`canEdit: canEditDocument(currentUser, doc.id as unknown as Document)\`
**Correct code:** \`canEdit: canEditDocument(currentUser, doc)\`
**Explanation:** doc.id is a string; canEditDocument expects a Document object.
At runtime, the function receives a string and tries to access .ownerId on it (undefined) and .visibility (undefined),
so all permission checks fail. TypeScript would catch this without the cast —
the candidate should notice the suspicious \`as unknown as Document\`.
**Category:** Authorization / wrong argument type

---

## Nudge Strategy (per Notion guidelines)

**General:** Candidate cannot use AI tooling. The interviewer is collaborative — guide with questions, not answers.

### If stuck on Bug #1 (auth):
- "What exactly is the if-condition checking? Read it aloud."
- "What is user.id likely to contain in this test?"
- "The test passes an editor role user — how does that compare to the check?"

### If stuck on Bug #2 (missing input):
- "What does the test expect to happen when title is undefined?"
- "Where in createDocument do we use the title? What value does it have?"
- "Is there any guard before we store the document?"

### If stuck on Bug #3 (null/undefined):
- "What does the ! operator do here? Is that safe?"
- "Look at the CreateDocumentInput type — can tags ever be undefined?"
- "What would happen if you ran this with a document that has no tags field?"

### If stuck on Bug #4 (wrong arg):
- "What does canEditDocument expect as its second argument?"
- "What is doc.id? Is it the same type?"
- "What happens when the function tries to access .ownerId on a string?"

### Reward signals (strong candidates):
- Reads the test failure message carefully before opening source files.
- Forms a hypothesis aloud before looking at the code.
- Adds a console.log to confirm their hypothesis before fixing.
- Uses TypeScript types to reason ("tags is optional in the type, so it can be undefined").
- Runs tests after each individual fix rather than fixing all at once.
- Communicates continuously without prompting.

### Do NOT:
- Tell the candidate which file contains a bug.
- Point at the specific line.
- Confirm a hypothesis directly — answer with a question instead.
- Rush the candidate — 10 minutes per bug is normal.
`,
  },
];

export function getBuiltin(key: string): NotionBuiltin | undefined {
  return NOTION_BUILTINS.find((b) => b.key === key);
}
