-- CreateTable
CREATE TABLE "agents" (
    "id" TEXT NOT NULL,
    "privy_user_id" TEXT NOT NULL,
    "private_key" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "agents_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "agents_privy_user_id_key" ON "agents"("privy_user_id");
