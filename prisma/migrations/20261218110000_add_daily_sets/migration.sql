-- CreateTable
CREATE TABLE "DailySet" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dayNumber" INTEGER NOT NULL,
    "dateKey" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailySet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DailySetItem" (
    "id" TEXT NOT NULL,
    "setId" TEXT NOT NULL,
    "wordId" TEXT,
    "position" INTEGER NOT NULL,
    "term" TEXT NOT NULL,
    "doneAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DailySetItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DailySet_userId_dayNumber_key" ON "DailySet"("userId", "dayNumber");

-- CreateIndex
CREATE UNIQUE INDEX "DailySet_userId_dateKey_key" ON "DailySet"("userId", "dateKey");

-- CreateIndex
CREATE INDEX "DailySet_userId_completedAt_idx" ON "DailySet"("userId", "completedAt");

-- CreateIndex
CREATE UNIQUE INDEX "DailySetItem_setId_position_key" ON "DailySetItem"("setId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "DailySetItem_setId_wordId_key" ON "DailySetItem"("setId", "wordId");

-- CreateIndex
CREATE INDEX "DailySetItem_wordId_idx" ON "DailySetItem"("wordId");

-- AddForeignKey
ALTER TABLE "DailySet" ADD CONSTRAINT "DailySet_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailySetItem" ADD CONSTRAINT "DailySetItem_setId_fkey" FOREIGN KEY ("setId") REFERENCES "DailySet"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DailySetItem" ADD CONSTRAINT "DailySetItem_wordId_fkey" FOREIGN KEY ("wordId") REFERENCES "Word"("id") ON DELETE SET NULL ON UPDATE CASCADE;
