-- Archivage automatique des événements passés, et popup « c'est rangé » vue une fois par membre
CREATE TABLE "EventArchive" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "familyId" TEXT NOT NULL,
    "eventName" TEXT NOT NULL,
    "eventDay" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "giftCount" INTEGER NOT NULL DEFAULT 0,
    "archivedAt" DATETIME NOT NULL,
    CONSTRAINT "EventArchive_familyId_fkey" FOREIGN KEY ("familyId") REFERENCES "Family" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "EventArchive_familyId_eventDay_key" ON "EventArchive"("familyId", "eventDay");
ALTER TABLE "Membership" ADD COLUMN "archiveSeenId" TEXT;
