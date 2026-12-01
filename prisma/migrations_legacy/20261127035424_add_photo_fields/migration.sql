/*
  Warnings:

  - Added the required column `label` to the `ProgressPhoto` table without a default value. This is not possible if the table is not empty.
  - Added the required column `url` to the `ProgressPhoto` table without a default value. This is not possible if the table is not empty.

*/
-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_ProgressPhoto" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "thumbnailUrl" TEXT,
    "path" TEXT NOT NULL,
    "width" INTEGER,
    "height" INTEGER,
    "date" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "weight" REAL,
    "bodyFat" REAL,
    "notes" TEXT,
    "tags" TEXT NOT NULL DEFAULT '',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    "userId" TEXT NOT NULL,
    CONSTRAINT "ProgressPhoto_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ProgressPhoto" ("bodyFat", "createdAt", "date", "height", "id", "notes", "path", "type", "updatedAt", "userId", "weight", "width") SELECT "bodyFat", "createdAt", "date", "height", "id", "notes", "path", "type", "updatedAt", "userId", "weight", "width" FROM "ProgressPhoto";
DROP TABLE "ProgressPhoto";
ALTER TABLE "new_ProgressPhoto" RENAME TO "ProgressPhoto";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
