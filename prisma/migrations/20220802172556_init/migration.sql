-- CreateTable
CREATE TABLE "Userlist" (
    "userid" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Adminstats" (
    "userid" TEXT NOT NULL,
    "accepted" INTEGER NOT NULL DEFAULT 0,
    "denied" INTEGER NOT NULL DEFAULT 0
);

-- CreateIndex
CREATE UNIQUE INDEX "Userlist_userid_key" ON "Userlist"("userid");

-- CreateIndex
CREATE UNIQUE INDEX "Adminstats_userid_key" ON "Adminstats"("userid");
