/*
  Warnings:

  - A unique constraint covering the columns `[tournament_id,team_name]` on the table `teams` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `tournament_id` to the `teams` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "teams_team_name_key";

-- AlterTable
ALTER TABLE "teams" ADD COLUMN     "tournament_id" INTEGER NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "teams_tournament_id_team_name_key" ON "teams"("tournament_id", "team_name");

-- AddForeignKey
ALTER TABLE "teams" ADD CONSTRAINT "teams_tournament_id_fkey" FOREIGN KEY ("tournament_id") REFERENCES "tournaments"("tournament_id") ON DELETE RESTRICT ON UPDATE CASCADE;
