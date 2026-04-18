-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_memberships" (
    "user_id" INTEGER NOT NULL,
    "project_id" INTEGER NOT NULL,
    "joined_at" INTEGER NOT NULL DEFAULT (strftime('%s','now')),
    "quit_at" INTEGER,
    "confirmed_by" INTEGER,

    PRIMARY KEY ("project_id", "user_id"),
    CONSTRAINT "memberships_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "memberships_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "memberships_confirmed_by_fkey" FOREIGN KEY ("confirmed_by") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_memberships" ("confirmed_by", "joined_at", "project_id", "quit_at", "user_id") SELECT "confirmed_by", "joined_at", "project_id", "quit_at", "user_id" FROM "memberships";
DROP TABLE "memberships";
ALTER TABLE "new_memberships" RENAME TO "memberships";
CREATE TABLE "new_projects" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "owner_id" INTEGER NOT NULL,
    "created_at" INTEGER NOT NULL DEFAULT (strftime('%s','now')),
    "deleted_at" INTEGER,
    CONSTRAINT "projects_owner_id_fkey" FOREIGN KEY ("owner_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_projects" ("created_at", "deleted_at", "description", "id", "name", "owner_id") SELECT "created_at", "deleted_at", "description", "id", "name", "owner_id" FROM "projects";
DROP TABLE "projects";
ALTER TABLE "new_projects" RENAME TO "projects";
CREATE TABLE "new_suggested_tasks" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "project_id" INTEGER NOT NULL,
    "user_id" INTEGER NOT NULL,
    "suggested_at" INTEGER NOT NULL DEFAULT (strftime('%s','now')),
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "task_id" INTEGER,
    CONSTRAINT "suggested_tasks_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "suggested_tasks_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "suggested_tasks_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_suggested_tasks" ("description", "id", "name", "project_id", "status", "suggested_at", "task_id", "user_id") SELECT "description", "id", "name", "project_id", "status", "suggested_at", "task_id", "user_id" FROM "suggested_tasks";
DROP TABLE "suggested_tasks";
ALTER TABLE "new_suggested_tasks" RENAME TO "suggested_tasks";
CREATE TABLE "new_tasks" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "project_id" INTEGER NOT NULL,
    "created_by" INTEGER,
    "created_at" INTEGER NOT NULL DEFAULT (strftime('%s','now')),
    "done_by" INTEGER,
    "done_at" INTEGER,
    "assigned_to_id" INTEGER,
    "deleted_at" INTEGER,
    CONSTRAINT "tasks_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "tasks_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "tasks_done_by_fkey" FOREIGN KEY ("done_by") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "tasks_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_tasks" ("assigned_to_id", "created_at", "created_by", "deleted_at", "description", "done_at", "done_by", "id", "name", "project_id") SELECT "assigned_to_id", "created_at", "created_by", "deleted_at", "description", "done_at", "done_by", "id", "name", "project_id" FROM "tasks";
DROP TABLE "tasks";
ALTER TABLE "new_tasks" RENAME TO "tasks";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
