/*
  Warnings:

  - A unique constraint covering the columns `[matchNumber]` on the table `matches` will be added. If there are existing duplicate values, this will fail.
  - Made the column `matchNumber` on table `matches` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "matches" ALTER COLUMN "matchNumber" SET NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "matches_matchNumber_key" ON "matches"("matchNumber");
