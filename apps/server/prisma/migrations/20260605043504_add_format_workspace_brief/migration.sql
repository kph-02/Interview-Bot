-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Interview" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "company" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "level" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "focusAreas" TEXT NOT NULL,
    "evaluationCategories" TEXT NOT NULL,
    "interviewPlan" TEXT NOT NULL,
    "codingChallenge" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "format" TEXT NOT NULL DEFAULT 'generic',
    "workspace" TEXT,
    "interviewerBrief" TEXT
);
INSERT INTO "new_Interview" ("codingChallenge", "company", "createdAt", "description", "durationMinutes", "evaluationCategories", "focusAreas", "id", "interviewPlan", "level", "role", "title") SELECT "codingChallenge", "company", "createdAt", "description", "durationMinutes", "evaluationCategories", "focusAreas", "id", "interviewPlan", "level", "role", "title" FROM "Interview";
DROP TABLE "Interview";
ALTER TABLE "new_Interview" RENAME TO "Interview";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
