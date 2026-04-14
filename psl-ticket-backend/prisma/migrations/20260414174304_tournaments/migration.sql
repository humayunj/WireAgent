/*
  Warnings:

  - The values [STANDARD,VIP] on the enum `Tier` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `teams` on the `matches` table. All the data in the column will be lost.
  - Added the required column `status` to the `matches` table without a default value. This is not possible if the table is not empty.
  - Added the required column `team1` to the `matches` table without a default value. This is not possible if the table is not empty.
  - Added the required column `team2` to the `matches` table without a default value. This is not possible if the table is not empty.
  - Added the required column `tournamentId` to the `matches` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "MatchStatus" AS ENUM ('completed', 'abandoned', 'upcoming');

-- AlterEnum
BEGIN;
CREATE TYPE "Tier_new" AS ENUM ('vip', 'standard');
ALTER TABLE "tickets" ALTER COLUMN "tier" TYPE "Tier_new" USING ("tier"::text::"Tier_new");
ALTER TYPE "Tier" RENAME TO "Tier_old";
ALTER TYPE "Tier_new" RENAME TO "Tier";
DROP TYPE "public"."Tier_old";
COMMIT;

-- AlterTable
ALTER TABLE "matches" DROP COLUMN "teams",
ADD COLUMN     "matchNumber" INTEGER,
ADD COLUMN     "playoffMatchName" TEXT,
ADD COLUMN     "result" TEXT,
ADD COLUMN     "scorecardUrl" TEXT,
ADD COLUMN     "status" "MatchStatus" NOT NULL,
ADD COLUMN     "team1" TEXT NOT NULL,
ADD COLUMN     "team1Score" TEXT,
ADD COLUMN     "team2" TEXT NOT NULL,
ADD COLUMN     "team2Score" TEXT,
ADD COLUMN     "tournamentId" TEXT NOT NULL,
ALTER COLUMN "priceStandard" SET DATA TYPE DECIMAL(65,30),
ALTER COLUMN "priceVip" SET DATA TYPE DECIMAL(65,30);

-- AlterTable
ALTER TABLE "tickets" ALTER COLUMN "unitPrice" SET DATA TYPE DECIMAL(65,30),
ALTER COLUMN "amount" SET DATA TYPE DECIMAL(65,30);

-- CreateTable
CREATE TABLE "tournaments" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "season" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tournaments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "matches_tournamentId_idx" ON "matches"("tournamentId");

-- AddForeignKey
ALTER TABLE "matches" ADD CONSTRAINT "matches_tournamentId_fkey" FOREIGN KEY ("tournamentId") REFERENCES "tournaments"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
