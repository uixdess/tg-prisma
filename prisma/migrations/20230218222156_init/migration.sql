-- RedefineTables
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "firstname" TEXT NOT NULL,
    "ip" TEXT NOT NULL,
    "amount" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "userid" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "url" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "msgid" TEXT NOT NULL DEFAULT ''
);
INSERT INTO "new_User" ("amount", "date", "firstname", "id", "ip", "status", "url", "userid", "username") SELECT "amount", "date", "firstname", "id", "ip", "status", "url", "userid", "username" FROM "User";
DROP TABLE "User";
ALTER TABLE "new_User" RENAME TO "User";
PRAGMA foreign_key_check;
PRAGMA foreign_keys=ON;
