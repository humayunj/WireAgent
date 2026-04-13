-- CreateEnum
CREATE TYPE "Tier" AS ENUM ('STANDARD', 'VIP');

-- CreateTable
CREATE TABLE "matches" (
    "id" TEXT NOT NULL,
    "teams" TEXT NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "venue" TEXT,
    "available" INTEGER NOT NULL DEFAULT 240,
    "priceStandard" DECIMAL(12,2) NOT NULL,
    "priceVip" DECIMAL(12,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "matches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tickets" (
    "id" TEXT NOT NULL,
    "ticketCode" TEXT NOT NULL,
    "matchId" TEXT NOT NULL,
    "tier" "Tier" NOT NULL,
    "seat" TEXT NOT NULL,
    "unitPrice" DECIMAL(12,2) NOT NULL,
    "amount" DECIMAL(12,2) NOT NULL,
    "paymentRef" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "tickets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tickets_ticketCode_key" ON "tickets"("ticketCode");

-- CreateIndex
CREATE INDEX "tickets_matchId_idx" ON "tickets"("matchId");

-- AddForeignKey
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_matchId_fkey" FOREIGN KEY ("matchId") REFERENCES "matches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
