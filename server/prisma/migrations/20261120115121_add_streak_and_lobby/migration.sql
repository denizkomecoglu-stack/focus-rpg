-- AlterTable
ALTER TABLE "User" ADD COLUMN     "lastStudyDate" TIMESTAMP(3),
ADD COLUMN     "lobbyCode" TEXT,
ADD COLUMN     "streak" INTEGER NOT NULL DEFAULT 0;
